"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { occurrences, offers, reservations } from "@/db/schema";
import { isStaff, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { cancelOccurrence, confirmOccurrenceManually, seatCounts } from "@/lib/booking";
import { parseMoneyToCents } from "@/lib/money";
import { loadOwnOffer, regionTimezone } from "@/lib/offers";
import { deadlineBefore, planOccurrences } from "@/lib/schedule";
import type { ActionState } from "@/components/action-form";

const addSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Bitte ein Datum wählen." }),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, { error: "Bitte eine Startzeit angeben." }),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, { error: "Bitte eine Endzeit angeben." }),
    repeat: z.enum(["none", "weekly", "biweekly"]),
    count: z.coerce.number().int().min(1).max(26, { error: "Höchstens 26 Wiederholungen." }),
    minParticipants: z.coerce.number().int().min(1, { error: "Mindestens 1." }).max(500),
    maxParticipants: z.coerce.number().int().min(1, { error: "Mindestens 1." }).max(500, { error: "Höchstens 500." }),
    bookingHours: z.coerce.number().int().min(0).max(24 * 14),
    decisionHours: z.coerce.number().int().min(2, { error: "Mindestens 2 Stunden vor Beginn." }).max(24 * 21),
  })
  .refine((v) => v.maxParticipants >= v.minParticipants, { path: ["maxParticipants"], error: "Maximal muss mindestens so groß wie die Mindestteilnehmerzahl sein." });

/** Termine anlegen – einzeln oder wiederkehrend (gleiche seriesId). */
export async function addOccurrences(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser({ verified: true });
  const offer = await loadOwnOffer(user, String(fd.get("offerId") ?? ""));
  if (!offer) return { message: "Angebot nicht gefunden." };
  if (["archived", "suspended", "rejected"].includes(offer.status)) return { message: "Für dieses Angebot können keine Termine angelegt werden." };
  const p = addSchema.safeParse(Object.fromEntries(["date", "startTime", "endTime", "repeat", "count", "minParticipants", "maxParticipants", "bookingHours", "decisionHours"].map((k) => [k, fd.get(k) ?? ""])));
  if (!p.success) {
    const e: Record<string, string> = {};
    for (const i of p.error.issues) e[String(i.path[0])] ??= i.message;
    return { errors: e };
  }
  const v = p.data;
  let price = offer.priceCents;
  if (offer.type === "experience") {
    const raw = String(fd.get("price") ?? "").trim();
    if (raw) {
      const c = parseMoneyToCents(raw);
      if (c === null || c < 100) return { errors: { price: "Ungültiger Preis." } };
      price = c;
    }
  } else price = 0;
  const guaranteed = fd.get("guaranteed") === "on";
  const tz = await regionTimezone(offer.regionId);
  const plan = planOccurrences({ date: v.date, startTime: v.startTime, endTime: v.endTime, repeat: v.repeat, count: v.count, timeZone: tz });
  const now = new Date();
  if (plan[0].startsAt.getTime() < now.getTime() + 3600000) return { errors: { date: "Der Termin muss mindestens 1 Stunde in der Zukunft liegen." } };
  if (plan[0].endsAt.getTime() - plan[0].startsAt.getTime() > 24 * 3600000) return { errors: { endTime: "Ein Termin darf höchstens 24 Stunden dauern." } };
  const existing = await db
    .select({ s: occurrences.startsAt })
    .from(occurrences)
    .where(and(eq(occurrences.offerId, offer.id), inArray(occurrences.status, ["scheduled", "confirmed"])));
  const taken = new Set(existing.map((e) => e.s.getTime()));
  const rows = plan.filter((x) => !taken.has(x.startsAt.getTime()));
  if (!rows.length) return { errors: { date: "Zu diesem Zeitpunkt gibt es bereits einen Termin." } };
  const seriesId = rows.length > 1 ? randomUUID() : null;
  await db.insert(occurrences).values(
    rows.map((r) => ({
      offerId: offer.id,
      seriesId,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
      priceCents: price,
      currency: offer.currency,
      minParticipants: v.minParticipants,
      maxParticipants: v.maxParticipants,
      bookingDeadline: deadlineBefore(r.startsAt, v.bookingHours),
      decisionDeadline: guaranteed ? null : deadlineBefore(r.startsAt, v.decisionHours),
      guaranteed,
      weatherDependent: fd.get("weatherDependent") === "on",
    })),
  );
  await audit(user.id, "occurrence.create", "offer", offer.id, { count: rows.length, seriesId });
  revalidatePath(`/dashboard/angebote/${offer.id}`);
  revalidatePath(`/erlebnis/${offer.slug}`);
  const skipped = plan.length - rows.length;
  return { ok: true, message: `${rows.length} ${rows.length === 1 ? "Termin" : "Termine"} angelegt${skipped ? ` (${skipped} bereits vorhanden, übersprungen)` : ""}.` };
}

async function ownOccurrence(occurrenceId: string) {
  const user = await requireUser({ verified: true });
  if (!z.uuid().safeParse(occurrenceId).success) return null;
  const [row] = await db.select({ occ: occurrences, offer: offers }).from(occurrences).innerJoin(offers, eq(occurrences.offerId, offers.id)).where(eq(occurrences.id, occurrenceId));
  if (!row) return null;
  if (row.offer.ownerUserId !== user.id && !isStaff(user)) return null;
  return { ...row, user, as: (row.offer.ownerUserId === user.id ? "host" : "admin") as "host" | "admin" };
}

/** Kapazität/Mindestzahl anpassen – nie unter die bereits reservierten Plätze. */
export async function updateOccurrence(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await ownOccurrence(String(fd.get("id") ?? ""));
  if (!ctx) return { message: "Termin nicht gefunden." };
  const max = Number(fd.get("maxParticipants"));
  const min = Number(fd.get("minParticipants"));
  const guaranteed = fd.get("guaranteed") === "on";
  if (!Number.isInteger(max) || max < 1 || max > 500) return { errors: { maxParticipants: "Ungültige Anzahl." } };
  if (!Number.isInteger(min) || min < 1 || min > max) return { errors: { minParticipants: "Mindestens 1 und nicht größer als die Höchstzahl." } };
  const res = await db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occurrences).where(eq(occurrences.id, ctx.occ.id)).for("update");
    if (!["scheduled", "confirmed"].includes(occ.status) || occ.startsAt <= new Date()) return { message: "Dieser Termin kann nicht mehr geändert werden." };
    const c = await seatCounts(tx, occ.id);
    if (max < c.activeSeats + c.heldSeats) return { errors: { maxParticipants: `Es sind bereits ${c.activeSeats + c.heldSeats} Plätze reserviert.` } };
    // Nach einer Bestätigung ändert sich die Mindestzahl nicht mehr (Zusage an Teilnehmende).
    const newMin = occ.status === "confirmed" || occ.guaranteed ? occ.minParticipants : min;
    await tx
      .update(occurrences)
      .set({
        maxParticipants: max,
        minParticipants: Math.min(newMin, max),
        guaranteed: occ.guaranteed || guaranteed,
        decisionDeadline: occ.guaranteed || guaranteed ? null : occ.decisionDeadline,
        updatedAt: new Date(),
      })
      .where(eq(occurrences.id, occ.id));
    await audit(ctx.user.id, "occurrence.update", "occurrence", occ.id, { max, min: newMin, guaranteed: occ.guaranteed || guaranteed }, tx);
    return { ok: true, message: "Termin aktualisiert." };
  });
  revalidatePath(`/dashboard/termine/${ctx.occ.id}`);
  revalidatePath(`/erlebnis/${ctx.offer.slug}`);
  return res;
}

export async function cancelOccurrenceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await ownOccurrence(String(fd.get("id") ?? ""));
  if (!ctx) return { message: "Termin nicht gefunden." };
  if (fd.get("confirm") !== "on") return { errors: { confirm: "Bitte bestätige die Absage." } };
  const r = await cancelOccurrence(ctx.occ.id, { userId: ctx.user.id, as: ctx.as }, String(fd.get("reason") ?? ""));
  if (!r.ok) {
    const m = { reason_required: "Bitte gib eine Begründung (mind. 10 Zeichen) an.", not_cancellable: "Dieser Termin kann nicht mehr abgesagt werden.", forbidden: "Keine Berechtigung.", not_found: "Termin nicht gefunden." }[r.error];
    return r.error === "reason_required" ? { errors: { reason: m } } : { message: m };
  }
  revalidatePath(`/erlebnis/${ctx.offer.slug}`);
  return { ok: true, message: `Termin abgesagt. ${r.notified} ${r.notified === 1 ? "Reservierung wurde" : "Reservierungen wurden"} benachrichtigt.` };
}

export async function confirmOccurrenceAction(fd: FormData) {
  const ctx = await ownOccurrence(String(fd.get("id") ?? ""));
  if (!ctx) redirect("/dashboard");
  const r = await confirmOccurrenceManually(ctx.occ.id, { userId: ctx.user.id, as: ctx.as });
  revalidatePath(`/erlebnis/${ctx.offer.slug}`);
  redirect(`/dashboard/termine/${ctx.occ.id}?${r.ok ? `bestaetigt=${r.notified}` : "fehler=bestaetigen"}`);
}

/** Termin löschen – nur, solange es nie eine Reservierung gab. */
export async function deleteOccurrence(fd: FormData) {
  const ctx = await ownOccurrence(String(fd.get("id") ?? ""));
  if (!ctx) redirect("/dashboard");
  const [any] = await db.select({ n: sql<number>`count(*)::int` }).from(reservations).where(eq(reservations.occurrenceId, ctx.occ.id));
  if (Number(any.n) > 0) redirect(`/dashboard/termine/${ctx.occ.id}?fehler=loeschen`);
  await db.delete(occurrences).where(eq(occurrences.id, ctx.occ.id));
  await audit(ctx.user.id, "occurrence.delete", "occurrence", ctx.occ.id);
  revalidatePath(`/erlebnis/${ctx.offer.slug}`);
  redirect(`/dashboard/angebote/${ctx.offer.id}?schritt=termine&geloescht=1`);
}

export async function setAttendance(fd: FormData) {
  const id = String(fd.get("reservationId") ?? "");
  const value = String(fd.get("value") ?? "");
  if (!["attended", "no_show", "unknown"].includes(value) || !z.uuid().safeParse(id).success) return;
  const [r] = await db.select().from(reservations).where(eq(reservations.id, id));
  if (!r) return;
  const ctx = await ownOccurrence(r.occurrenceId);
  if (!ctx || ctx.occ.startsAt > new Date()) return;
  await db.update(reservations).set({ attendance: value as "attended" | "no_show" | "unknown", updatedAt: new Date() }).where(eq(reservations.id, id));
  revalidatePath(`/dashboard/termine/${ctx.occ.id}`);
}

export async function saveCompletionNote(fd: FormData) {
  const ctx = await ownOccurrence(String(fd.get("id") ?? ""));
  if (!ctx) return;
  await db.update(occurrences).set({ completionNote: String(fd.get("note") ?? "").trim().slice(0, 1000) || null, updatedAt: new Date() }).where(eq(occurrences.id, ctx.occ.id));
  revalidatePath(`/dashboard/termine/${ctx.occ.id}`);
}
