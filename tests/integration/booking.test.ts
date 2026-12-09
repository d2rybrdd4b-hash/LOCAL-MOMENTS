import { beforeEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications, occurrences, reservations } from "@/db/schema";
import {
  cancelOccurrence,
  cancelReservationByParticipant,
  createReservation,
  processDeadlines,
  seatCounts,
  verifyReservation,
} from "@/lib/booking";
import { makeOccurrence, makeWorld, resetDb } from "../support/factory";

const base = { name: "Anna Test", acceptTerms: true };

/** Holt das Bestätigungstoken aus der protokollierten E-Mail (wie ein echter Nutzer). */
async function verifyTokenFor(email: string) {
  const mails = await db.select().from(notifications).where(and(eq(notifications.toEmail, email), eq(notifications.type, "reservation_verify")));
  const m = mails.at(-1)!.bodyText.match(/token=([A-Za-z0-9_-]+)/);
  return m![1];
}

describe("Reservierungssystem", () => {
  beforeEach(resetDb);

  it("reserviert zwei Plätze, bestätigt per E-Mail und benachrichtigt den Gastgeber", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id);
    const r = await createReservation({ ...base, occurrenceId: occ.id, seats: 2, email: "Anna@Example.de" });
    expect(r).toMatchObject({ ok: true, status: "pending_verification" });

    // gehaltene Plätze zählen bereits gegen die Kapazität
    expect(await seatCounts(db, occ.id)).toEqual({ activeSeats: 0, heldSeats: 2 });

    const v = await verifyReservation(await verifyTokenFor("anna@example.de"));
    expect(v.ok).toBe(true);
    expect(await seatCounts(db, occ.id)).toEqual({ activeSeats: 2, heldSeats: 0 });

    const [res] = await db.select().from(reservations).where(eq(reservations.occurrenceId, occ.id));
    expect(res.totalCents).toBe(9800);
    expect(res.snapshot.unitPriceCents).toBe(4900);

    const types = (await db.select().from(notifications)).map((n) => n.type).sort();
    expect(types).toEqual(["host_new_reservation", "reservation_confirmed", "reservation_verify"]);
    // ohne SMTP wird nichts als "versendet" ausgegeben
    expect((await db.select().from(notifications)).every((n) => n.status === "logged_only")).toBe(true);
  });

  it("verhindert Überbuchung, wenn zwei Personen gleichzeitig den letzten Platz reservieren", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id, { maxParticipants: 1, minParticipants: 1 });
    const results = await Promise.all([
      createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "a@test.de" }),
      createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "b@test.de" }),
      createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "c@test.de" }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.error === "not_enough_seats")).toHaveLength(2);
  });

  it("lehnt ausgebuchte Termine ab und gibt Plätze nach Ablauf der Bestätigungsfrist frei", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id, { maxParticipants: 2, minParticipants: 1 });
    expect((await createReservation({ ...base, occurrenceId: occ.id, seats: 2, email: "a@test.de" })).ok).toBe(true);
    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "b@test.de" })).toEqual({ ok: false, error: "not_enough_seats" });

    // 31 Minuten später ist die Haltefrist abgelaufen
    const later = new Date(Date.now() + 31 * 60000);
    const s = await processDeadlines(later);
    expect(s.expired).toBe(1);
    expect((await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "b@test.de" }, later)).ok).toBe(true);
  });

  it("behandelt doppelte Absendung idempotent und verhindert Doppelbuchung derselben E-Mail", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id);
    const a = await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "a@test.de", idempotencyKey: "k1" });
    const b = await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "a@test.de", idempotencyKey: "k1" });
    expect(a.ok && b.ok && a.code === b.code && b.duplicate).toBe(true);
    const c = await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "A@test.de", idempotencyKey: "k2" });
    expect(c).toEqual({ ok: false, error: "already_reserved" });
    expect(await db.$count(reservations)).toBe(1);
  });

  it("lehnt vergangene, abgesagte und ungültige Anfragen ab", async () => {
    const w = await makeWorld();
    const past = await makeOccurrence(w.offer.id, {
      startsAt: new Date(Date.now() - 3600000),
      endsAt: new Date(Date.now() - 1800000),
      bookingDeadline: new Date(Date.now() - 7200000),
      decisionDeadline: null,
    });
    expect(await createReservation({ ...base, occurrenceId: past.id, seats: 1, email: "a@test.de" })).toEqual({ ok: false, error: "past" });
    const occ = await makeOccurrence(w.offer.id);
    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 0, email: "a@test.de" })).toEqual({ ok: false, error: "invalid_seats" });
    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 1.5, email: "a@test.de" })).toEqual({ ok: false, error: "invalid_seats" });
    expect(await createReservation({ ...base, acceptTerms: false, occurrenceId: occ.id, seats: 1, email: "a@test.de" })).toEqual({ ok: false, error: "terms_required" });
  });

  it("bestätigt einen Termin automatisch, wenn die Mindestteilnehmerzahl zur Frist erreicht ist", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id, { minParticipants: 2 });
    const user = { id: w.owner.id, email: "x@test.de", emailVerifiedAt: new Date() };
    // angemeldete, verifizierte Nutzer brauchen keine erneute E-Mail-Bestätigung
    const r = await createReservation({ ...base, occurrenceId: occ.id, seats: 2, email: "x@test.de", user });
    expect(r).toMatchObject({ ok: true, status: "active" });
    const [o1] = await db.select().from(occurrences).where(eq(occurrences.id, occ.id));
    expect(o1.minReachedAt).not.toBeNull();
    expect(o1.status).toBe("scheduled");

    const afterDeadline = new Date(occ.decisionDeadline!.getTime() + 60000);
    expect((await processDeadlines(afterDeadline)).confirmed).toBe(1);
    expect((await processDeadlines(afterDeadline)).confirmed).toBe(0); // idempotent
    const [o2] = await db.select().from(occurrences).where(eq(occurrences.id, occ.id));
    expect(o2.status).toBe("confirmed");

    // spätere Stornierung setzt den bestätigten Termin NICHT zurück
    const [res] = await db.select().from(reservations).where(eq(reservations.occurrenceId, occ.id));
    expect((await cancelReservationByParticipant(res.id, { userId: w.owner.id }, afterDeadline)).ok).toBe(true);
    const [o3] = await db.select().from(occurrences).where(eq(occurrences.id, occ.id));
    expect(o3.status).toBe("confirmed");
  });

  it("sagt einen Termin automatisch ab, wenn die Mindestteilnehmerzahl nicht erreicht wurde", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id, { minParticipants: 6 });
    const user = { id: w.owner.id, email: "x@test.de", emailVerifiedAt: new Date() };
    await createReservation({ ...base, occurrenceId: occ.id, seats: 3, email: "x@test.de", user });
    const s = await processDeadlines(new Date(occ.decisionDeadline!.getTime() + 1000));
    expect(s.cancelled).toBe(1);
    const [o] = await db.select().from(occurrences).where(eq(occurrences.id, occ.id));
    expect(o.status).toBe("cancelled");
    expect(o.cancelledBy).toBe("system");
    const [r] = await db.select().from(reservations).where(eq(reservations.occurrenceId, occ.id));
    expect(r.status).toBe("cancelled");
    const types = (await db.select().from(notifications)).map((n) => n.type);
    expect(types).toContain("occurrence_cancelled_min");
    expect(types).toContain("host_occurrence_cancelled_min");
  });

  it("Gastgeber kann nur eigene Termine absagen – mit Begründung und Benachrichtigung", async () => {
    const w = await makeWorld();
    const other = await makeWorld();
    const occ = await makeOccurrence(w.offer.id, { guaranteed: true, status: "confirmed", decisionDeadline: null });
    const user = { id: w.owner.id, email: "x@test.de", emailVerifiedAt: new Date() };
    await createReservation({ ...base, occurrenceId: occ.id, seats: 2, email: "x@test.de", user });

    expect(await cancelOccurrence(occ.id, { userId: other.owner.id, as: "host" }, "Ich darf das nicht absagen")).toEqual({ ok: false, error: "forbidden" });
    expect(await cancelOccurrence(occ.id, { userId: w.owner.id, as: "host" }, "kurz")).toEqual({ ok: false, error: "reason_required" });
    const r = await cancelOccurrence(occ.id, { userId: w.owner.id, as: "host" }, "Sturmwarnung am Gipfel – Sicherheit geht vor.");
    expect(r).toEqual({ ok: true, notified: 1 });
    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "y@test.de" })).toEqual({ ok: false, error: "cancelled" });
  });

  it("Verwaltungslink eines Fremden erlaubt keine Stornierung", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id);
    await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "a@test.de" });
    const [res] = await db.select().from(reservations);
    expect(await cancelReservationByParticipant(res.id, { manageToken: "falsch" })).toEqual({ ok: false, error: "not_found" });
    expect(await cancelReservationByParticipant(res.id, { userId: w.owner.id })).toEqual({ ok: false, error: "not_found" });
  });

  it("nicht veröffentlichte Angebote sind nicht buchbar", async () => {
    const w = await makeWorld();
    await db.update((await import("@/db/schema")).offers).set({ status: "pending_review" });
    const occ = await makeOccurrence(w.offer.id);
    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "a@test.de" })).toEqual({ ok: false, error: "not_bookable" });
  });
});
