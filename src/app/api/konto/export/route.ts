import { eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { consents, hostDocuments, hostProfiles, legalAcceptances, offers, questions, reservations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

/** Datenauskunft (Art. 15 DSGVO): alle zum Konto gespeicherten Daten als JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Nicht angemeldet", { status: 401 });
  const email = user.email.toLowerCase();
  const [host] = await db.select().from(hostProfiles).where(eq(hostProfiles.userId, user.id));
  const data = {
    exportiertAm: new Date().toISOString(),
    konto: { id: user.id, name: user.name, email: user.email, emailBestaetigt: user.emailVerifiedAt, rolle: user.role, erstellt: user.createdAt, letzteAnmeldung: user.lastLoginAt },
    reservierungen: (await db.select().from(reservations).where(or(eq(reservations.userId, user.id), sql`lower(${reservations.email}) = ${email}`))).map(
      ({ verifyTokenHash: _v, manageTokenHash: _m, idempotencyKey: _i, ...r }) => r,
    ),
    einwilligungen: (await db.select().from(consents).where(sql`lower(${consents.email}) = ${email}`)).map(({ tokenHash: _t, ...c }) => c),
    fragen: await db.select().from(questions).where(eq(questions.userId, user.id)),
    gastgeberprofil: host ?? null,
    nachweise: host ? (await db.select().from(hostDocuments).where(eq(hostDocuments.hostId, host.id))).map(({ storageKey: _s, ...d }) => d) : [],
    angebote: await db.select().from(offers).where(eq(offers.ownerUserId, user.id)),
    bestaetigteRechtstexte: (await db.select().from(legalAcceptances).where(eq(legalAcceptances.userId, user.id))).map(({ key, version, acceptedAt }) => ({ dokument: key, version, bestaetigtAm: acceptedAt })),
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="meine-daten.json"`, "Cache-Control": "no-store" },
  });
}
