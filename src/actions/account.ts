"use server";
import { and, eq, gt, inArray, or, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { consents, occurrences, offers, reservations, sessions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { cancelReservationByParticipant } from "@/lib/booking";

export async function updateProfile(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/anmelden");
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  if (name.length >= 2) await db.update(users).set({ name, updatedAt: new Date() }).where(eq(users.id, user.id));
  redirect("/konto?gespeichert=1");
}

export async function withdrawNewsletter() {
  const user = await getCurrentUser();
  if (!user) redirect("/anmelden");
  await db.update(consents).set({ status: "withdrawn", withdrawnAt: new Date() }).where(and(sql`lower(${consents.email}) = ${user.email.toLowerCase()}`, eq(consents.purpose, "newsletter")));
  redirect("/konto?newsletter=aus");
}

/**
 * Konto löschen (Recht auf Löschung). Künftige Reservierungen werden storniert,
 * personenbezogene Daten in vergangenen Reservierungen werden anonymisiert.
 * Bei eigenen, noch laufenden Angeboten muss zuerst archiviert werden.
 */
export async function deleteAccount(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/anmelden");
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "LÖSCHEN") redirect("/konto?loeschen=bestaetigen#datenschutz");
  const now = new Date();
  const running = await db
    .select({ id: occurrences.id })
    .from(occurrences)
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .where(and(eq(offers.ownerUserId, user.id), gt(occurrences.startsAt, now), inArray(occurrences.status, ["scheduled", "confirmed"])))
    .limit(1);
  if (running.length) redirect("/konto?loeschen=angebote#datenschutz");

  const mine = await db
    .select()
    .from(reservations)
    .where(and(or(eq(reservations.userId, user.id), sql`lower(${reservations.email}) = ${user.email.toLowerCase()}`), inArray(reservations.status, ["active", "pending_verification"])));
  for (const r of mine) await cancelReservationByParticipant(r.id, { userId: user.id }).catch(() => null);
  await db
    .update(reservations)
    .set({ name: "Gelöschtes Konto", email: sql`'geloescht-' || ${reservations.id} || '@invalid.example'`, phone: null, note: null, userId: null })
    .where(or(eq(reservations.userId, user.id), sql`lower(${reservations.email}) = ${user.email.toLowerCase()}`));
  await db.delete(consents).where(sql`lower(${consents.email}) = ${user.email.toLowerCase()}`);
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await db
    .update(users)
    .set({ status: "deleted", name: "Gelöschtes Konto", email: `geloescht-${user.id}@invalid.example`, passwordHash: null, updatedAt: now })
    .where(eq(users.id, user.id));
  await audit(user.id, "account.delete", "user", user.id);
  redirect("/?konto=geloescht");
}
