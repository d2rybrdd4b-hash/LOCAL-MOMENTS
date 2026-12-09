"use server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { consents } from "@/db/schema";
import { randomToken, sha256 } from "@/lib/crypto";
import { sendMailNow } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { clientKey } from "@/lib/request";
import { appUrl, brand } from "@/config/brand";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

/** Double-Opt-in: Einwilligung erst nach Klick auf den Bestätigungslink gültig. */
export async function subscribeNewsletter(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Danke!" }; // Honeypot
  const parsed = z.object({ email: z.email().max(200) }).safeParse({ email: String(fd.get("email") ?? "").trim().toLowerCase() });
  if (!parsed.success) return { errors: { email: "Bitte gib eine gültige E-Mail-Adresse ein." } };
  if (!(await rateLimit(`nl:${await clientKey()}`, 5, 3600))) return { message: "Zu viele Anfragen. Bitte später erneut versuchen." };
  const email = parsed.data.email;
  const token = randomToken();
  const [existing] = await db.select().from(consents).where(and(sql`lower(${consents.email}) = ${email}`, eq(consents.purpose, "newsletter")));
  if (existing?.status === "granted") return { ok: true, message: "Du bist bereits angemeldet." };
  if (existing) {
    await db.update(consents).set({ tokenHash: sha256(token), status: "pending" }).where(eq(consents.id, existing.id));
  } else {
    await db.insert(consents).values({ email, purpose: "newsletter", tokenHash: sha256(token), source: "startseite" });
  }
  await sendMailNow({
    to: email,
    type: "newsletter_confirm",
    subject: `Bitte bestätige deine Newsletter-Anmeldung – ${brand.name}`,
    lines: [
      "Hallo,",
      `bitte bestätige, dass du den wöchentlichen Newsletter von ${brand.name} erhalten möchtest. Ohne Bestätigung erhältst du keine weiteren E-Mails.`,
      "Du kannst den Newsletter jederzeit über den Link in jeder Ausgabe abbestellen.",
    ],
    action: { label: "Anmeldung bestätigen", url: appUrl(`/newsletter/bestaetigen?token=${token}`) },
  });
  return { ok: true, message: "Fast geschafft! Bitte bestätige die Anmeldung über den Link in deinem Postfach." };
}
