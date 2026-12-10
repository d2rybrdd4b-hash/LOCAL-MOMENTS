import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, legalAcceptances, users } from "@/db/schema";
import { acceptLegal, getCurrentLegal, pendingLegalForUser, publishLegalVersion, recordCurrentAcceptances } from "@/lib/legal";
import { resetDb } from "../support/factory";

async function makeUser(email: string, createdAt = new Date(Date.now() - 86400000)) {
  const [u] = await db.insert(users).values({ email, name: email.split("@")[0], role: email.startsWith("admin") ? "admin" : "member", createdAt }).returning();
  return u;
}

describe("Rechtstexte mit Versionen", () => {
  beforeEach(resetDb);

  it("ohne Eintrag gilt die Ausgangsfassung als Version 1", async () => {
    const d = await getCurrentLegal("datenschutz");
    expect(d.version).toBe(1);
    expect(d.publishedAt).toBeNull();
    expect(d.body).toContain("## 1. Verantwortlicher");
  });

  it("Veröffentlichen erhöht die Version, wird protokolliert und ist sofort aktuell", async () => {
    const admin = await makeUser("admin@test.de");
    const v2 = await publishLegalVersion({ key: "datenschutz", title: "Datenschutzerklärung", body: "## Neu\nText der Version zwei.", note: "Hosting ergänzt", material: false, actorUserId: admin.id });
    const v3 = await publishLegalVersion({ key: "datenschutz", title: "Datenschutzerklärung", body: "## Neu\nText der Version drei.", note: "Karte ergänzt", material: true, actorUserId: admin.id });
    expect([v2.version, v3.version]).toEqual([2, 3]);
    expect((await getCurrentLegal("datenschutz")).body).toContain("Version drei");
    const logs = await db.select().from(auditLogs).where(eq(auditLogs.action, "legal.publish"));
    expect(logs).toHaveLength(2);
  });

  it("gleichzeitige Veröffentlichungen bekommen unterschiedliche Nummern", async () => {
    const admin = await makeUser("admin@test.de");
    const p = (i: number) => publishLegalVersion({ key: "richtlinien", title: "Richtlinien", body: `## R\nFassung ${i} mit genug Text.`, note: "x", material: false, actorUserId: admin.id });
    const rows = await Promise.all([p(1), p(2), p(3)]);
    expect(rows.map((r) => r.version).sort()).toEqual([2, 3, 4]);
  });

  it("wesentliche Änderung: Bestandsnutzer müssen bestätigen, neue Nutzer nicht", async () => {
    const admin = await makeUser("admin@test.de");
    const old = await makeUser("alt@test.de");
    await recordCurrentAcceptances(old.id, ["datenschutz", "teilnahmebedingungen", "richtlinien"]);
    await publishLegalVersion({ key: "datenschutz", title: "Datenschutzerklärung", body: "## Neu\nWesentlich geänderte Fassung.", note: "Neuer Dienstleister", material: true, actorUserId: admin.id });

    expect((await pendingLegalForUser(old, false)).map((p) => [p.key, p.version])).toEqual([["datenschutz", 2]]);

    const fresh = await makeUser("neu@test.de", new Date(Date.now() + 1000));
    await recordCurrentAcceptances(fresh.id, ["datenschutz", "teilnahmebedingungen", "richtlinien"]);
    expect(await pendingLegalForUser(fresh, false)).toEqual([]);

    // veraltete Version kann nicht bestätigt werden, aktuelle schon – danach kein Hinweis mehr
    expect(await acceptLegal(old.id, "datenschutz", 1)).toEqual({ ok: false, error: "outdated" });
    expect(await acceptLegal(old.id, "datenschutz", 2)).toEqual({ ok: true });
    expect(await acceptLegal(old.id, "datenschutz", 2)).toEqual({ ok: true }); // doppelt ist harmlos
    expect(await pendingLegalForUser(old, false)).toEqual([]);
    expect(await db.select().from(legalAcceptances).where(eq(legalAcceptances.userId, old.id))).toHaveLength(4);
  });

  it("Gastgeberbedingungen betreffen nur Gastgeber", async () => {
    const admin = await makeUser("admin@test.de");
    const guest = await makeUser("gast@test.de");
    await publishLegalVersion({ key: "gastgeberbedingungen", title: "Gastgeberbedingungen", body: "## Neu\nNeue Pflichten für Gastgeber.", note: "Versicherung", material: true, actorUserId: admin.id });
    expect(await pendingLegalForUser(guest, false)).toEqual([]);
    expect((await pendingLegalForUser(guest, true, new Date(Date.now() - 86400000))).map((p) => p.key)).toEqual(["gastgeberbedingungen"]);
  });
});
