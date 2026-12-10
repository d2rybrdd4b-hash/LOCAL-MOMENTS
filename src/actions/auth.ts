"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { consumeAuthToken, createSession, destroySession, findUserByEmail, getCurrentUser, issueAuthToken } from "@/lib/auth";
import { sendMailNow } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { clientKey } from "@/lib/request";
import { appUrl, brand } from "@/config/brand";
import { recordCurrentAcceptances } from "@/lib/legal";

export type AuthState = { error?: string; fields?: Record<string, string>; message?: string } | null;

function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/konto";
}

const passwordSchema = z
  .string()
  .min(10, "Mindestens 10 Zeichen.")
  .max(200)
  .refine((p) => /[a-zäöü]/.test(p) && /[A-ZÄÖÜ]/.test(p), "Groß- und Kleinbuchstaben verwenden.")
  .refine((p) => /[\d\W_]/.test(p), "Mindestens eine Zahl oder ein Sonderzeichen.");

export async function sendVerificationMail(userId: string, email: string, name: string) {
  const token = await issueAuthToken(userId, "verify_email");
  await sendMailNow({
    to: email,
    userId,
    type: "verify_email",
    subject: `Bitte bestätige deine E-Mail-Adresse – ${brand.name}`,
    lines: [`Hallo ${name},`, `willkommen beim ${brand.name}! Bitte bestätige deine E-Mail-Adresse. Der Link ist 48 Stunden gültig.`],
    action: { label: "E-Mail-Adresse bestätigen", url: appUrl(`/konto-bestaetigen?token=${token}`) },
  });
}

export async function register(_: AuthState, fd: FormData): Promise<AuthState> {
  if (fd.get("website")) return { error: "Ungültige Anfrage." };
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Bitte gib deinen Namen an.").max(80),
      email: z.email("Bitte gib eine gültige E-Mail-Adresse an.").max(200),
      password: passwordSchema,
      terms: z.literal("on", { error: "Bitte akzeptiere die Bedingungen." }),
    })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return { fields };
  }
  if (!(await rateLimit(`reg:${await clientKey()}`, 10, 3600))) return { error: "Zu viele Versuche. Bitte später erneut." };
  const email = parsed.data.email.trim().toLowerCase();
  const existing = await findUserByEmail(email);
  if (existing) {
    await sendMailNow({
      to: email,
      type: "account_exists",
      subject: `Du hast bereits ein Konto – ${brand.name}`,
      lines: ["Jemand (vermutlich du) wollte sich mit dieser E-Mail-Adresse registrieren. Du hast bereits ein Konto.", "Falls du dein Passwort vergessen hast, kannst du dich auch per Login-Link anmelden."],
      action: { label: "Zur Anmeldung", url: appUrl("/anmelden") },
    });
    return { message: "Bitte prüfe dein Postfach – wir haben dir eine E-Mail mit den nächsten Schritten geschickt." };
  }
  const [user] = await db
    .insert(users)
    .values({ email, name: parsed.data.name, passwordHash: await hashPassword(parsed.data.password) })
    .returning();
  // Nachweis: mit der Registrierung akzeptierte Fassungen
  await recordCurrentAcceptances(user.id, ["datenschutz", "teilnahmebedingungen", "richtlinien"]);
  await sendVerificationMail(user.id, user.email, user.name);
  await createSession(user.id);
  redirect(safeNext(fd.get("next")) === "/konto" ? "/konto?willkommen=1" : safeNext(fd.get("next")));
}

export async function login(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const key = await clientKey();
  if (!(await rateLimit(`login:${key}`, 20, 900)) || !(await rateLimit(`login:${email}`, 8, 900))) {
    return { error: "Zu viele Anmeldeversuche. Bitte warte 15 Minuten oder nutze den Login-Link." };
  }
  const user = await findUserByEmail(email);
  const ok = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !ok || user.status !== "active") return { error: "E-Mail-Adresse oder Passwort ist nicht korrekt." };
  await createSession(user.id);
  redirect(safeNext(fd.get("next")));
}

/** Anmeldung per E-Mail-Link (ohne Passwort). Antwort verrät nicht, ob ein Konto existiert. */
export async function requestMagicLink(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) return { fields: { email: "Bitte gib eine gültige E-Mail-Adresse an." } };
  if (!(await rateLimit(`magic:${await clientKey()}`, 10, 3600)) || !(await rateLimit(`magic:${email}`, 4, 3600))) {
    return { error: "Zu viele Anfragen. Bitte später erneut." };
  }
  const user = await findUserByEmail(email);
  if (user && user.status === "active") {
    const token = await issueAuthToken(user.id, "magic_login");
    await sendMailNow({
      to: email,
      userId: user.id,
      type: "magic_login",
      subject: `Dein Login-Link – ${brand.name}`,
      lines: [`Hallo ${user.name},`, "hier ist dein Login-Link. Er ist 20 Minuten gültig und kann nur einmal verwendet werden.", "Falls du das nicht angefordert hast, ignoriere diese E-Mail."],
      action: { label: "Jetzt anmelden", url: appUrl(`/login-link?token=${token}&next=${encodeURIComponent(safeNext(fd.get("next")))}`) },
    });
  }
  return { message: "Falls ein Konto mit dieser Adresse existiert, haben wir dir einen Login-Link geschickt." };
}

export async function requestPasswordReset(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!(await rateLimit(`reset:${await clientKey()}`, 10, 3600))) return { error: "Zu viele Anfragen." };
  const user = await findUserByEmail(email);
  if (user && user.status === "active") {
    const token = await issueAuthToken(user.id, "password_reset");
    await sendMailNow({
      to: email,
      userId: user.id,
      type: "password_reset",
      subject: `Passwort zurücksetzen – ${brand.name}`,
      lines: ["Du kannst dein Passwort über den folgenden Link neu setzen. Er ist 60 Minuten gültig.", "Falls du das nicht angefordert hast, ignoriere diese E-Mail – dein Passwort bleibt unverändert."],
      action: { label: "Neues Passwort setzen", url: appUrl(`/passwort-neu?token=${token}`) },
    });
  }
  return { message: "Falls ein Konto mit dieser Adresse existiert, haben wir dir einen Link geschickt." };
}

export async function setNewPassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const pw = passwordSchema.safeParse(String(fd.get("password") ?? ""));
  if (!pw.success) return { fields: { password: pw.error.issues[0].message } };
  const userId = await consumeAuthToken(String(fd.get("token") ?? ""), "password_reset");
  if (!userId) return { error: "Der Link ist ungültig oder abgelaufen. Bitte fordere einen neuen an." };
  await db.update(users).set({ passwordHash: await hashPassword(pw.data), updatedAt: new Date() }).where(eq(users.id, userId));
  // alle bestehenden Sitzungen beenden
  await db.delete(sessions).where(eq(sessions.userId, userId));
  await createSession(userId);
  redirect("/konto?passwort=neu");
}

export async function resendVerification() {
  const user = await getCurrentUser();
  if (!user || user.emailVerifiedAt) redirect("/konto");
  if (await rateLimit(`verify:${user.id}`, 3, 3600)) await sendVerificationMail(user.id, user.email, user.name);
  redirect("/konto?gesendet=1");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
