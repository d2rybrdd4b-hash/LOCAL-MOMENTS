import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications, occurrences, offers, users } from "@/db/schema";
import { confirmOccurrenceManually, createReservation, processDeadlines, verifyReservation } from "@/lib/booking";
import { makeOccurrence, makeWorld, resetDb } from "../support/factory";

const base = { name: "Bea Test", acceptTerms: true };

describe("Regeln für Treffen und Gastgeber", () => {
  beforeEach(resetDb);

  it("kostenlose Treffen: nur mit bestätigtem Konto und passender E-Mail", async () => {
    const w = await makeWorld();
    await db.update(offers).set({ type: "meetup", priceCents: 0 }).where(eq(offers.id, w.offer.id));
    const occ = await makeOccurrence(w.offer.id, { priceCents: 0, minParticipants: 1 });
    const [unverified] = await db.insert(users).values({ email: "neu@test.de", name: "Neu" }).returning();
    const [verified] = await db.insert(users).values({ email: "ok@test.de", name: "Ok", emailVerifiedAt: new Date() }).returning();

    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "gast@test.de" })).toEqual({ ok: false, error: "account_required" });
    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "neu@test.de", user: unverified })).toEqual({ ok: false, error: "account_required" });
    // fremde E-Mail-Adresse mit eigenem Konto
    expect(await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "andere@test.de", user: verified })).toEqual({ ok: false, error: "account_required" });
    const r = await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "ok@test.de", user: verified });
    expect(r.ok).toBe(true);
  });

  it("Gastgeber kann einen Termin vor Erreichen der Mindestzahl selbst bestätigen – nur den eigenen", async () => {
    const w = await makeWorld();
    const other = await makeWorld();
    const occ = await makeOccurrence(w.offer.id, { minParticipants: 6 });
    const r = await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "bea@test.de" });
    const mail = (await db.select().from(notifications).where(eq(notifications.type, "reservation_verify")))[0];
    expect(r.ok && (await verifyReservation(mail.bodyText.match(/token=([A-Za-z0-9_-]+)/)![1])).ok).toBe(true);

    expect(await confirmOccurrenceManually(occ.id, { userId: other.owner.id, as: "host" })).toEqual({ ok: false, error: "forbidden" });
    expect(await confirmOccurrenceManually(occ.id, { userId: w.owner.id, as: "host" })).toEqual({ ok: true, notified: 1 });
    expect(await confirmOccurrenceManually(occ.id, { userId: w.owner.id, as: "host" })).toEqual({ ok: false, error: "not_confirmable" });

    // bestätigt bleibt bestätigt: keine automatische Absage zur Entscheidungsfrist
    await processDeadlines(new Date(occ.startsAt.getTime() - 3600000));
    const [o] = await db.select().from(occurrences).where(eq(occurrences.id, occ.id));
    expect(o.status).toBe("confirmed");
  });

  it("Termine gesperrter Gastgeber sind nicht buchbar", async () => {
    const w = await makeWorld();
    const occ = await makeOccurrence(w.offer.id);
    await db.update(offers).set({ status: "suspended" }).where(eq(offers.id, w.offer.id));
    const r = await createReservation({ ...base, occurrenceId: occ.id, seats: 1, email: "x@test.de" });
    expect(r.ok).toBe(false);
  });
});
