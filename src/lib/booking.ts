/**
 * Reservierungsdienst (ohne Onlinezahlung).
 *
 * Sicherheit gegen Überbuchung:
 *  1. Jeder schreibende Vorgang sperrt die Terminzeile (SELECT … FOR UPDATE).
 *  2. Belegte Plätze werden innerhalb der Sperre aus den Reservierungen berechnet.
 *  3. Ein eindeutiger Teilindex verhindert doppelte Reservierungen derselben E-Mail.
 *  4. Idempotenzschlüssel verhindern Doppelabsendungen.
 */
import { and, eq, gt, inArray, lte, or, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import {
  hostProfiles,
  occurrences,
  offers,
  places,
  regions,
  reservations,
  users,
  type Occurrence,
  type ReservationSnapshot,
} from "@/db/schema";
import { brand, appUrl } from "@/config/brand";
import { humanCode, randomToken, sha256 } from "./crypto";
import { computeAvailability } from "./availability";
import { deliverQueued, queueMail } from "./mail";
import { formatDateTime, formatDateLong, formatTime } from "./time";
import { formatMoney } from "./money";
import { audit } from "./audit";

export type BookingError =
  | "not_found"
  | "not_bookable"
  | "cancelled"
  | "past"
  | "closed"
  | "not_enough_seats"
  | "already_reserved"
  | "invalid_seats"
  | "phone_required"
  | "terms_required"
  | "account_required";

export type CreateReservationInput = {
  occurrenceId: string;
  seats: number;
  name: string;
  email: string;
  phone?: string | null;
  note?: string | null;
  acceptTerms: boolean;
  idempotencyKey?: string | null;
  referralCode?: string | null;
  /** angemeldeter Benutzer mit bestätigter E-Mail → keine erneute Bestätigung nötig */
  user?: { id: string; email: string; emailVerifiedAt: Date | null } | null;
};

export type CreateReservationResult =
  | { ok: true; code: string; status: "pending_verification" | "active"; duplicate?: boolean; manageUrl?: string }
  | { ok: false; error: BookingError };

type Ctx = {
  occ: Occurrence;
  offer: typeof offers.$inferSelect;
  place: typeof places.$inferSelect;
  region: typeof regions.$inferSelect;
  host: typeof hostProfiles.$inferSelect | null;
  owner: typeof users.$inferSelect;
};

/** Sperrt den Termin und lädt den Kontext. */
async function lockOccurrence(tx: Tx, occurrenceId: string): Promise<Ctx | null> {
  const locked = await tx.select().from(occurrences).where(eq(occurrences.id, occurrenceId)).for("update");
  const occ = locked[0];
  if (!occ) return null;
  const [row] = await tx
    .select({ offer: offers, place: places, region: regions, owner: users })
    .from(offers)
    .innerJoin(places, eq(offers.placeId, places.id))
    .innerJoin(regions, eq(offers.regionId, regions.id))
    .innerJoin(users, eq(offers.ownerUserId, users.id))
    .where(eq(offers.id, occ.offerId));
  if (!row) return null;
  const host = row.offer.hostId
    ? ((await tx.select().from(hostProfiles).where(eq(hostProfiles.id, row.offer.hostId)))[0] ?? null)
    : null;
  return { occ, ...row, host };
}

export async function seatCounts(tx: Tx | typeof db, occurrenceId: string, now = new Date()) {
  const [r] = await tx
    .select({
      active: sql<number>`coalesce(sum(${reservations.seats}) filter (where ${reservations.status} = 'active'), 0)::int`,
      held: sql<number>`coalesce(sum(${reservations.seats}) filter (where ${reservations.status} = 'pending_verification' and ${reservations.holdExpiresAt} > ${now}), 0)::int`,
    })
    .from(reservations)
    .where(eq(reservations.occurrenceId, occurrenceId));
  return { activeSeats: Number(r?.active ?? 0), heldSeats: Number(r?.held ?? 0) };
}

function organizerName(ctx: Ctx) {
  return ctx.host?.displayName ?? ctx.owner.name;
}

function buildSnapshot(ctx: Ctx): ReservationSnapshot {
  return {
    offerTitle: ctx.offer.title,
    offerSlug: ctx.offer.slug,
    offerType: ctx.offer.type,
    startsAt: ctx.occ.startsAt.toISOString(),
    endsAt: ctx.occ.endsAt.toISOString(),
    timezone: ctx.region.timezone,
    unitPriceCents: ctx.occ.priceCents,
    currency: ctx.occ.currency,
    minParticipants: ctx.occ.minParticipants,
    maxParticipants: ctx.occ.maxParticipants,
    guaranteed: ctx.occ.guaranteed,
    decisionDeadline: ctx.occ.decisionDeadline?.toISOString() ?? null,
    meetingPoint: ctx.offer.meetingPoint,
    placeName: ctx.place.name,
    hostName: organizerName(ctx),
    hostContact: ctx.host?.publicEmail ?? ctx.host?.publicPhone ?? null,
    paymentTerms: ctx.offer.paymentTerms,
    cancellationPolicy: ctx.offer.cancellationPolicy,
    weatherPolicy: ctx.offer.weatherPolicy,
  };
}

function executionLine(s: ReservationSnapshot, occStatus: Occurrence["status"]) {
  if (occStatus === "confirmed" || s.guaranteed) return "Durchführung: bestätigt – der Termin findet statt.";
  const dl = s.decisionDeadline ? ` Entscheidung spätestens am ${formatDateTime(s.decisionDeadline, s.timezone)}.` : "";
  return `Durchführung: noch offen – der Termin findet ab ${s.minParticipants} Teilnehmenden statt.${dl} Du wirst automatisch informiert.`;
}

function priceLines(s: ReservationSnapshot, seats: number): string[] {
  if (s.unitPriceCents === 0) return ["Preis: kostenlos"];
  return [
    `Preis: ${formatMoney(s.unitPriceCents, s.currency)} pro Person · Gesamt: ${formatMoney(s.unitPriceCents * seats, s.currency)}`,
    `Bezahlung: direkt beim Veranstalter. ${s.paymentTerms ?? ""}`.trim(),
    "Über den " + brand.name + " wird keine Zahlung abgewickelt – dies ist keine Zahlungsbestätigung.",
  ];
}

function summaryLines(s: ReservationSnapshot, seats: number, code: string): string[] {
  return [
    `Reservierungsnummer: ${code}`,
    `Erlebnis: ${s.offerTitle}`,
    `Termin: ${formatDateLong(s.startsAt, s.timezone)}, ${formatTime(s.startsAt, s.timezone)}–${formatTime(s.endsAt, s.timezone)} Uhr`,
    `Treffpunkt: ${s.meetingPoint} (${s.placeName})`,
    `Teilnehmende: ${seats}`,
    ...priceLines(s, seats),
    `Gastgeber: ${s.hostName}${s.hostContact ? ` · Kontakt: ${s.hostContact}` : ""}`,
  ];
}

/** Abgelaufene, unbestätigte Reservierungen freigeben. */
async function expireHolds(tx: Tx, now: Date, occurrenceId?: string) {
  await tx
    .update(reservations)
    .set({ status: "expired", updatedAt: now })
    .where(
      and(
        eq(reservations.status, "pending_verification"),
        lte(reservations.holdExpiresAt, now),
        occurrenceId ? eq(reservations.occurrenceId, occurrenceId) : undefined,
      ),
    );
}

function validateBookable(ctx: Ctx, now: Date): BookingError | null {
  if (ctx.offer.status !== "published") return "not_bookable";
  if (ctx.occ.status === "cancelled") return "cancelled";
  if (ctx.occ.status === "completed" || ctx.occ.startsAt <= now) return "past";
  if (ctx.occ.bookingDeadline <= now) return "closed";
  return null;
}

export async function createReservation(input: CreateReservationInput, now = new Date()): Promise<CreateReservationResult> {
  if (!input.acceptTerms) return { ok: false, error: "terms_required" };
  if (!Number.isInteger(input.seats) || input.seats < 1 || input.seats > brand.maxSeatsPerReservation) {
    return { ok: false, error: "invalid_seats" };
  }
  const email = input.email.trim().toLowerCase();

  // Idempotenz: dieselbe Absendung liefert dasselbe Ergebnis
  if (input.idempotencyKey) {
    const [dup] = await db.select().from(reservations).where(eq(reservations.idempotencyKey, input.idempotencyKey));
    if (dup) return { ok: true, code: dup.code, status: dup.status === "active" ? "active" : "pending_verification", duplicate: true };
  }

  const mailIds: (string | null)[] = [];
  let result: CreateReservationResult;
  try {
    result = await db.transaction(async (tx) => {
      const ctx = await lockOccurrence(tx, input.occurrenceId);
      if (!ctx) return { ok: false, error: "not_found" } as const;
      const invalid = validateBookable(ctx, now);
      if (invalid) return { ok: false, error: invalid } as const;
      if (ctx.offer.requiresPhone && !input.phone?.trim()) return { ok: false, error: "phone_required" } as const;
      // Kostenlose Gemeinschaftstreffen: nur mit bestätigtem Konto (Schutz der Teilnehmenden)
      if (ctx.offer.type === "meetup" && !(input.user?.emailVerifiedAt && input.user.email.toLowerCase() === input.email.trim().toLowerCase()))
        return { ok: false, error: "account_required" } as const;

      await expireHolds(tx, now, ctx.occ.id);

      const [existing] = await tx
        .select({ id: reservations.id })
        .from(reservations)
        .where(
          and(
            eq(reservations.occurrenceId, ctx.occ.id),
            sql`lower(${reservations.email}) = ${email}`,
            inArray(reservations.status, ["pending_verification", "active"]),
          ),
        );
      if (existing) return { ok: false, error: "already_reserved" } as const;

      const counts = await seatCounts(tx, ctx.occ.id, now);
      const avail = computeAvailability(ctx.occ, counts, now);
      if (avail.free < input.seats) return { ok: false, error: "not_enough_seats" } as const;

      const verifiedUser = !!input.user && !!input.user.emailVerifiedAt && input.user.email.toLowerCase() === email;
      const status = verifiedUser ? ("active" as const) : ("pending_verification" as const);
      const verifyToken = verifiedUser ? null : randomToken();
      const manageToken = randomToken();
      const snapshot = buildSnapshot(ctx);
      const code = humanCode();

      const [res] = await tx
        .insert(reservations)
        .values({
          code,
          occurrenceId: ctx.occ.id,
          userId: input.user?.id ?? null,
          name: input.name.trim(),
          email,
          phone: input.phone?.trim() || null,
          note: input.note?.trim() || null,
          seats: input.seats,
          unitPriceCents: ctx.occ.priceCents,
          totalCents: ctx.occ.priceCents * input.seats,
          currency: ctx.occ.currency,
          snapshot,
          status,
          verifyTokenHash: verifyToken ? sha256(verifyToken) : null,
          manageTokenHash: sha256(manageToken),
          holdExpiresAt: verifiedUser ? null : new Date(now.getTime() + brand.reservationHoldMinutes * 60000),
          verifiedAt: verifiedUser ? now : null,
          termsAcceptedAt: now,
          idempotencyKey: input.idempotencyKey ?? null,
          referralCode: input.referralCode ?? null,
        })
        .returning();

      const manageUrl = appUrl(`/reservierung/${res.code}?t=${manageToken}`);
      if (status === "pending_verification") {
        mailIds.push(
          await queueMail(tx, {
            to: email,
            type: "reservation_verify",
            subject: `Bitte bestätige deine Reservierung: ${snapshot.offerTitle}`,
            reservationId: res.id,
            lines: [
              `Hallo ${res.name},`,
              `bitte bestätige deine E-Mail-Adresse, um die Reservierung abzuschließen. Wir halten deine ${res.seats === 1 ? "Platz" : `${res.seats} Plätze`} für ${brand.reservationHoldMinutes} Minuten.`,
              "",
              ...summaryLines(snapshot, res.seats, res.code),
              "",
              "Falls du diese Reservierung nicht angefragt hast, ignoriere diese E-Mail einfach.",
            ],
            action: { label: "Reservierung bestätigen", url: appUrl(`/reservierung/bestaetigen?token=${verifyToken}`) },
          }),
        );
      } else {
        mailIds.push(...(await onActivated(tx, ctx, res.id, manageUrl, now)));
      }
      return { ok: true, code: res.code, status, manageUrl: status === "active" ? manageUrl : undefined } as const;
    });
  } catch (e) {
    // Eindeutigkeitsverletzung (gleichzeitige Doppelabsendung) → als bereits reserviert behandeln
    if ((e as { code?: string }).code === "23505") return { ok: false, error: "already_reserved" };
    throw e;
  }
  await deliverQueued(mailIds);
  return result;
}

/** Nach Aktivierung: Bestätigung an Teilnehmende, Info an Gastgeber, ggf. Mindestzahl-Hinweis. */
async function onActivated(tx: Tx, ctx: Ctx, reservationId: string, manageUrl: string, now: Date) {
  const ids: (string | null)[] = [];
  const [res] = await tx.select().from(reservations).where(eq(reservations.id, reservationId));
  const s = res.snapshot;
  ids.push(
    await queueMail(tx, {
      to: res.email,
      type: "reservation_confirmed",
      subject: `Reservierung bestätigt: ${s.offerTitle} (${res.code})`,
      reservationId: res.id,
      lines: [
        `Hallo ${res.name},`,
        "deine Reservierung ist gespeichert. Hier sind alle Details:",
        "",
        ...summaryLines(s, res.seats, res.code),
        executionLine(s, ctx.occ.status),
        s.cancellationPolicy ? `Stornobedingungen: ${s.cancellationPolicy}` : "",
        "",
        "Über den Link unten kannst du deine Reservierung jederzeit ansehen, in deinen Kalender eintragen oder stornieren.",
      ].filter((l, i, a) => !(l === "" && a[i - 1] === "")),
      action: { label: "Reservierung verwalten", url: manageUrl },
    }),
  );
  const counts = await seatCounts(tx, ctx.occ.id, now);
  ids.push(
    await queueMail(tx, {
      to: ctx.owner.email,
      userId: ctx.owner.id,
      type: "host_new_reservation",
      subject: `Neue Reservierung: ${s.offerTitle} am ${formatDateTime(s.startsAt, s.timezone)}`,
      reservationId: res.id,
      occurrenceId: ctx.occ.id,
      lines: [
        `Hallo ${organizerName(ctx)},`,
        `${res.name} hat ${res.seats} ${res.seats === 1 ? "Platz" : "Plätze"} reserviert (${res.code}).`,
        `Belegung jetzt: ${counts.activeSeats} von ${ctx.occ.maxParticipants} Plätzen${ctx.occ.guaranteed ? "" : ` (Mindestteilnehmerzahl: ${ctx.occ.minParticipants})`}.`,
        res.note ? `Nachricht: „${res.note}“` : "",
      ].filter(Boolean),
      action: { label: "Teilnehmerliste öffnen", url: appUrl(`/dashboard/termine/${ctx.occ.id}`) },
    }),
  );
  if (!ctx.occ.guaranteed && ctx.occ.status === "scheduled" && !ctx.occ.minReachedAt && counts.activeSeats >= ctx.occ.minParticipants) {
    await tx.update(occurrences).set({ minReachedAt: now, updatedAt: now }).where(eq(occurrences.id, ctx.occ.id));
    ids.push(
      await queueMail(tx, {
        to: ctx.owner.email,
        userId: ctx.owner.id,
        type: "host_min_reached",
        occurrenceId: ctx.occ.id,
        dedupeKey: `min_reached:${ctx.occ.id}`,
        subject: `Mindestteilnehmerzahl erreicht: ${s.offerTitle}`,
        lines: [
          `Für deinen Termin am ${formatDateTime(s.startsAt, s.timezone)} ist die Mindestteilnehmerzahl von ${ctx.occ.minParticipants} erreicht.`,
          ctx.occ.decisionDeadline
            ? `Zum Ablauf der Entscheidungsfrist (${formatDateTime(ctx.occ.decisionDeadline, s.timezone)}) wird der Termin automatisch bestätigt, sofern die Mindestzahl dann weiterhin erreicht ist.`
            : "",
        ].filter(Boolean),
      }),
    );
  }
  return ids;
}

export type VerifyResult =
  | { ok: true; code: string; manageUrl: string; alreadyActive?: boolean }
  | { ok: false; error: "invalid" | "expired_full" | "not_bookable" };

/** E-Mail-Bestätigung einer Reservierung. */
export async function verifyReservation(token: string, now = new Date()): Promise<VerifyResult> {
  if (!token || token.length > 200) return { ok: false, error: "invalid" };
  const hash = sha256(token);
  const [pre] = await db.select().from(reservations).where(eq(reservations.verifyTokenHash, hash));
  if (!pre) return { ok: false, error: "invalid" };

  const mailIds: (string | null)[] = [];
  const result = await db.transaction(async (tx): Promise<VerifyResult> => {
    const ctx = await lockOccurrence(tx, pre.occurrenceId);
    if (!ctx) return { ok: false, error: "invalid" };
    const [res] = await tx.select().from(reservations).where(eq(reservations.id, pre.id)).for("update");
    const manageToken = randomToken();
    const manageUrl = appUrl(`/reservierung/${res.code}?t=${manageToken}`);
    if (res.status === "active") {
      await tx.update(reservations).set({ manageTokenHash: sha256(manageToken) }).where(eq(reservations.id, res.id));
      return { ok: true, code: res.code, manageUrl, alreadyActive: true };
    }
    if (res.status === "cancelled") return { ok: false, error: "invalid" };
    const invalid = validateBookable(ctx, now);
    if (invalid) return { ok: false, error: "not_bookable" };

    // Haltefrist abgelaufen? Dann nur bestätigen, wenn noch genügend Plätze frei sind.
    const holdValid = res.status === "pending_verification" && res.holdExpiresAt && res.holdExpiresAt > now;
    if (!holdValid) {
      const counts = await seatCounts(tx, ctx.occ.id, now);
      const free = ctx.occ.maxParticipants - counts.activeSeats - counts.heldSeats;
      if (free < res.seats) {
        await tx.update(reservations).set({ status: "expired", updatedAt: now }).where(eq(reservations.id, res.id));
        return { ok: false, error: "expired_full" };
      }
      // Falls inzwischen eine andere aktive Reservierung mit derselben E-Mail existiert
      const [other] = await tx
        .select({ id: reservations.id })
        .from(reservations)
        .where(
          and(
            eq(reservations.occurrenceId, ctx.occ.id),
            sql`lower(${reservations.email}) = ${res.email.toLowerCase()}`,
            inArray(reservations.status, ["pending_verification", "active"]),
            sql`${reservations.id} <> ${res.id}`,
          ),
        );
      if (other) return { ok: false, error: "invalid" };
    }
    await tx
      .update(reservations)
      .set({ status: "active", verifiedAt: now, holdExpiresAt: null, verifyTokenHash: null, manageTokenHash: sha256(manageToken), updatedAt: now })
      .where(eq(reservations.id, res.id));
    mailIds.push(...(await onActivated(tx, ctx, res.id, manageUrl, now)));
    return { ok: true, code: res.code, manageUrl };
  });
  await deliverQueued(mailIds);
  return result;
}

/** Reservierung über den sicheren Verwaltungslink laden. */
export async function getReservationByManageToken(code: string, token: string) {
  if (!token || token.length > 200) return null;
  const [res] = await db
    .select()
    .from(reservations)
    .where(and(eq(reservations.code, code), eq(reservations.manageTokenHash, sha256(token))));
  return res ?? null;
}

export type CancelResult = { ok: true } | { ok: false; error: "not_found" | "not_cancellable" };

/** Stornierung durch Teilnehmende (Verwaltungslink oder eigenes Konto). */
export async function cancelReservationByParticipant(
  reservationId: string,
  auth: { manageToken?: string; userId?: string },
  now = new Date(),
): Promise<CancelResult> {
  const [pre] = await db.select().from(reservations).where(eq(reservations.id, reservationId));
  if (!pre) return { ok: false, error: "not_found" };
  const authorized =
    (auth.manageToken && sha256(auth.manageToken) === pre.manageTokenHash) || (auth.userId && pre.userId === auth.userId);
  if (!authorized) return { ok: false, error: "not_found" };

  const mailIds: (string | null)[] = [];
  const result = await db.transaction(async (tx): Promise<CancelResult> => {
    const ctx = await lockOccurrence(tx, pre.occurrenceId);
    if (!ctx) return { ok: false, error: "not_found" };
    const [res] = await tx.select().from(reservations).where(eq(reservations.id, pre.id)).for("update");
    if (!["active", "pending_verification"].includes(res.status)) return { ok: false, error: "not_cancellable" };
    if (ctx.occ.startsAt <= now) return { ok: false, error: "not_cancellable" };
    await tx
      .update(reservations)
      .set({ status: "cancelled", cancelledAt: now, cancelledBy: "participant", updatedAt: now })
      .where(eq(reservations.id, res.id));
    // Hinweis: Ein bereits bestätigter Termin bleibt bestätigt (kein unkontrollierter Statuswechsel).
    if (res.status === "active") {
      const counts = await seatCounts(tx, ctx.occ.id, now);
      const s = res.snapshot;
      mailIds.push(
        await queueMail(tx, {
          to: res.email,
          type: "reservation_cancelled_participant",
          reservationId: res.id,
          subject: `Stornierung bestätigt: ${s.offerTitle} (${res.code})`,
          lines: [
            `Hallo ${res.name},`,
            `deine Reservierung ${res.code} für „${s.offerTitle}“ am ${formatDateTime(s.startsAt, s.timezone)} wurde storniert.`,
            s.unitPriceCents > 0 && s.cancellationPolicy ? `Bitte beachte die Stornobedingungen des Veranstalters: ${s.cancellationPolicy}` : "",
          ].filter(Boolean),
        }),
        await queueMail(tx, {
          to: ctx.owner.email,
          userId: ctx.owner.id,
          type: "host_reservation_cancelled",
          reservationId: res.id,
          occurrenceId: ctx.occ.id,
          subject: `Stornierung: ${s.offerTitle} am ${formatDateTime(s.startsAt, s.timezone)}`,
          lines: [
            `${res.name} hat die Reservierung ${res.code} (${res.seats} ${res.seats === 1 ? "Platz" : "Plätze"}) storniert.`,
            `Belegung jetzt: ${counts.activeSeats} von ${ctx.occ.maxParticipants} Plätzen.`,
          ],
          action: { label: "Teilnehmerliste öffnen", url: appUrl(`/dashboard/termine/${ctx.occ.id}`) },
        }),
      );
    }
    return { ok: true };
  });
  await deliverQueued(mailIds);
  return result;
}

/** Absage eines Termins durch Gastgeber oder Administration – mit Begründung und Benachrichtigung. */
export async function cancelOccurrence(
  occurrenceId: string,
  actor: { userId: string; as: "host" | "admin" },
  reason: string,
  now = new Date(),
): Promise<{ ok: true; notified: number } | { ok: false; error: "not_found" | "forbidden" | "not_cancellable" | "reason_required" }> {
  if (reason.trim().length < 10) return { ok: false, error: "reason_required" };
  const mailIds: (string | null)[] = [];
  const result = await db.transaction(async (tx) => {
    const ctx = await lockOccurrence(tx, occurrenceId);
    if (!ctx) return { ok: false, error: "not_found" } as const;
    if (actor.as === "host" && ctx.offer.ownerUserId !== actor.userId) return { ok: false, error: "forbidden" } as const;
    if (ctx.occ.status === "cancelled" || ctx.occ.status === "completed" || ctx.occ.endsAt <= now) {
      return { ok: false, error: "not_cancellable" } as const;
    }
    await tx
      .update(occurrences)
      .set({ status: "cancelled", cancelledAt: now, cancelReason: reason.trim(), cancelledBy: actor.as, updatedAt: now })
      .where(eq(occurrences.id, ctx.occ.id));
    const affected = await tx
      .update(reservations)
      .set({ status: "cancelled", cancelledAt: now, cancelledBy: actor.as, cancelReason: reason.trim(), updatedAt: now })
      .where(and(eq(reservations.occurrenceId, ctx.occ.id), inArray(reservations.status, ["active", "pending_verification"])))
      .returning();
    for (const r of affected) {
      mailIds.push(
        await queueMail(tx, {
          to: r.email,
          type: "occurrence_cancelled",
          reservationId: r.id,
          occurrenceId: ctx.occ.id,
          subject: `Abgesagt: ${r.snapshot.offerTitle} am ${formatDateTime(r.snapshot.startsAt, r.snapshot.timezone)}`,
          lines: [
            `Hallo ${r.name},`,
            `leider wurde der Termin „${r.snapshot.offerTitle}“ am ${formatDateTime(r.snapshot.startsAt, r.snapshot.timezone)} abgesagt.`,
            `Begründung: ${reason.trim()}`,
            `Deine Reservierung ${r.code} ist damit aufgehoben.`,
            r.unitPriceCents > 0 ? "Da über die Plattform keine Zahlung erfolgt ist, ist keine Rückerstattung über uns nötig. Falls du direkt an den Veranstalter gezahlt hast, wende dich bitte an ihn." : "",
          ].filter(Boolean),
          action: { label: "Andere Erlebnisse entdecken", url: appUrl(`/erlebnisse`) },
        }),
      );
    }
    await audit(actor.userId, `occurrence.cancel.${actor.as}`, "occurrence", ctx.occ.id, { reason, notified: affected.length }, tx);
    return { ok: true, notified: affected.length } as const;
  });
  await deliverQueued(mailIds);
  return result;
}

/**
 * Gastgeber bestätigt die Durchführung vorzeitig (z. B. weil er auch mit weniger Personen stattfindet).
 * Eine einmal bestätigte Durchführung wird durch spätere Stornierungen nicht wieder aufgehoben.
 */
export async function confirmOccurrenceManually(
  occurrenceId: string,
  actor: { userId: string; as: "host" | "admin" },
  now = new Date(),
): Promise<{ ok: true; notified: number } | { ok: false; error: "not_found" | "forbidden" | "not_confirmable" }> {
  const mailIds: (string | null)[] = [];
  const result = await db.transaction(async (tx) => {
    const ctx = await lockOccurrence(tx, occurrenceId);
    if (!ctx) return { ok: false, error: "not_found" } as const;
    if (actor.as === "host" && ctx.offer.ownerUserId !== actor.userId) return { ok: false, error: "forbidden" } as const;
    if (ctx.occ.status !== "scheduled" || ctx.occ.startsAt <= now) return { ok: false, error: "not_confirmable" } as const;
    await tx.update(occurrences).set({ status: "confirmed", confirmedAt: now, updatedAt: now }).where(eq(occurrences.id, occurrenceId));
    const active = await tx.select().from(reservations).where(and(eq(reservations.occurrenceId, occurrenceId), eq(reservations.status, "active")));
    const when = formatDateTime(ctx.occ.startsAt, ctx.region.timezone);
    for (const r of active) {
      mailIds.push(
        await queueMail(tx, {
          to: r.email,
          type: "occurrence_confirmed",
          reservationId: r.id,
          occurrenceId,
          dedupeKey: `occ_confirmed:${r.id}`,
          subject: `Es geht los: ${ctx.offer.title} findet statt`,
          lines: [`Hallo ${r.name},`, `der Veranstalter hat bestätigt: „${ctx.offer.title}“ am ${when} findet statt.`, `Treffpunkt: ${ctx.offer.meetingPoint} (${ctx.place.name})`],
          action: { label: "Erlebnis ansehen", url: appUrl(`/erlebnis/${ctx.offer.slug}`) },
        }),
      );
    }
    await audit(actor.userId, `occurrence.confirm.${actor.as}`, "occurrence", occurrenceId, { notified: active.length }, tx);
    return { ok: true, notified: active.length } as const;
  });
  await deliverQueued(mailIds);
  return result;
}

/**
 * Aufgabenplaner: läuft regelmäßig (z. B. alle 5 Minuten über /api/cron).
 * - gibt abgelaufene Platzreservierungen frei
 * - entscheidet über Termine mit abgelaufener Entscheidungsfrist
 * - versendet Erinnerungen und wiederholt fehlgeschlagene E-Mails
 * Idempotent: mehrfache Ausführung führt zu keinem doppelten Ergebnis.
 */
export async function processDeadlines(now = new Date()) {
  const summary = { expired: 0, confirmed: 0, cancelled: 0, completed: 0, reminders: 0 };
  const mailIds: (string | null)[] = [];

  const exp = await db
    .update(reservations)
    .set({ status: "expired", updatedAt: now })
    .where(and(eq(reservations.status, "pending_verification"), lte(reservations.holdExpiresAt, now)))
    .returning({ id: reservations.id });
  summary.expired = exp.length;

  const due = await db
    .select({ id: occurrences.id })
    .from(occurrences)
    .where(and(eq(occurrences.status, "scheduled"), eq(occurrences.guaranteed, false), lte(occurrences.decisionDeadline, now)));

  for (const { id } of due) {
    await db.transaction(async (tx) => {
      const ctx = await lockOccurrence(tx, id);
      if (!ctx || ctx.occ.status !== "scheduled") return; // bereits entschieden
      const counts = await seatCounts(tx, id, now);
      const active = await tx
        .select()
        .from(reservations)
        .where(and(eq(reservations.occurrenceId, id), eq(reservations.status, "active")));
      const when = formatDateTime(ctx.occ.startsAt, ctx.region.timezone);
      if (counts.activeSeats >= ctx.occ.minParticipants) {
        await tx.update(occurrences).set({ status: "confirmed", confirmedAt: now, updatedAt: now }).where(eq(occurrences.id, id));
        summary.confirmed++;
        for (const r of active) {
          mailIds.push(
            await queueMail(tx, {
              to: r.email,
              type: "occurrence_confirmed",
              reservationId: r.id,
              occurrenceId: id,
              dedupeKey: `occ_confirmed:${r.id}`,
              subject: `Es geht los: ${ctx.offer.title} findet statt`,
              lines: [
                `Hallo ${r.name},`,
                `gute Nachrichten: „${ctx.offer.title}“ am ${when} findet statt. Die Mindestteilnehmerzahl wurde erreicht.`,
                `Treffpunkt: ${ctx.offer.meetingPoint} (${ctx.place.name})`,
                r.unitPriceCents > 0 ? `Bezahlung direkt beim Veranstalter: ${formatMoney(r.totalCents, r.currency)} für ${r.seats} ${r.seats === 1 ? "Person" : "Personen"}.` : "",
              ].filter(Boolean),
              action: { label: "Erlebnis ansehen", url: appUrl(`/erlebnis/${ctx.offer.slug}`) },
            }),
          );
        }
        mailIds.push(
          await queueMail(tx, {
            to: ctx.owner.email,
            userId: ctx.owner.id,
            type: "host_occurrence_confirmed",
            occurrenceId: id,
            dedupeKey: `host_occ_confirmed:${id}`,
            subject: `Termin bestätigt: ${ctx.offer.title} am ${when}`,
            lines: [
              `Dein Termin wurde automatisch bestätigt: ${counts.activeSeats} von ${ctx.occ.maxParticipants} Plätzen sind reserviert.`,
              "Alle Teilnehmenden wurden informiert.",
            ],
            action: { label: "Teilnehmerliste öffnen", url: appUrl(`/dashboard/termine/${id}`) },
          }),
        );
      } else {
        const reason = `Die Mindestteilnehmerzahl von ${ctx.occ.minParticipants} wurde bis zur Entscheidungsfrist nicht erreicht.`;
        await tx
          .update(occurrences)
          .set({ status: "cancelled", cancelledAt: now, cancelledBy: "system", cancelReason: reason, updatedAt: now })
          .where(eq(occurrences.id, id));
        await tx
          .update(reservations)
          .set({ status: "cancelled", cancelledAt: now, cancelledBy: "system", cancelReason: reason, updatedAt: now })
          .where(and(eq(reservations.occurrenceId, id), inArray(reservations.status, ["active", "pending_verification"])));
        summary.cancelled++;
        for (const r of active) {
          mailIds.push(
            await queueMail(tx, {
              to: r.email,
              type: "occurrence_cancelled_min",
              reservationId: r.id,
              occurrenceId: id,
              dedupeKey: `occ_cancel_min:${r.id}`,
              subject: `Leider abgesagt: ${ctx.offer.title} am ${when}`,
              lines: [`Hallo ${r.name},`, `leider findet „${ctx.offer.title}“ am ${when} nicht statt.`, reason, "Deine Reservierung ist damit aufgehoben."],
              action: { label: "Andere Termine ansehen", url: appUrl(`/erlebnis/${ctx.offer.slug}`) },
            }),
          );
        }
        mailIds.push(
          await queueMail(tx, {
            to: ctx.owner.email,
            userId: ctx.owner.id,
            type: "host_occurrence_cancelled_min",
            occurrenceId: id,
            dedupeKey: `host_occ_cancel_min:${id}`,
            subject: `Automatisch abgesagt: ${ctx.offer.title} am ${when}`,
            lines: [reason, `Reserviert waren ${counts.activeSeats} Plätze. Alle Teilnehmenden wurden informiert.`],
          }),
        );
      }
      await audit(null, "occurrence.decision", "occurrence", id, { activeSeats: counts.activeSeats, min: ctx.occ.minParticipants }, tx);
    });
  }

  const done = await db
    .update(occurrences)
    .set({ status: "completed", updatedAt: now })
    .where(and(inArray(occurrences.status, ["scheduled", "confirmed"]), lte(occurrences.endsAt, now)))
    .returning({ id: occurrences.id });
  summary.completed = done.length;

  // Erinnerungen ~24 h vorher (nur bestätigte oder garantierte Termine)
  const soon = await db
    .select({ r: reservations, o: occurrences, offer: offers })
    .from(reservations)
    .innerJoin(occurrences, eq(reservations.occurrenceId, occurrences.id))
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .where(
      and(
        eq(reservations.status, "active"),
        or(eq(occurrences.status, "confirmed"), and(eq(occurrences.status, "scheduled"), eq(occurrences.guaranteed, true))),
        gt(occurrences.startsAt, now),
        lte(occurrences.startsAt, new Date(now.getTime() + 26 * 3600000)),
      ),
    );
  for (const { r, o, offer } of soon) {
    const id = await queueMail(db, {
      to: r.email,
      type: "reminder",
      reservationId: r.id,
      occurrenceId: o.id,
      dedupeKey: `reminder:${r.id}`,
      subject: `Erinnerung: ${offer.title} – ${formatDateTime(o.startsAt, r.snapshot.timezone)}`,
      lines: [
        `Hallo ${r.name},`,
        `bald ist es so weit: „${offer.title}“ am ${formatDateTime(o.startsAt, r.snapshot.timezone)}.`,
        `Treffpunkt: ${offer.meetingPoint}`,
        offer.bring.length ? `Bitte mitbringen: ${offer.bring.join(", ")}` : "",
        offer.weatherPolicy ? `Wetter: ${offer.weatherPolicy}` : "",
        "Viel Freude – und vielleicht lässt du das Handy ja einfach mal in der Tasche.",
      ].filter(Boolean),
    });
    if (id) {
      summary.reminders++;
      mailIds.push(id);
    }
  }

  await deliverQueued(mailIds);
  await deliverQueued(); // Wiederholung fehlgeschlagener/wartender E-Mails
  return summary;
}
