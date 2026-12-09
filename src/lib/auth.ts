import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, hostProfiles, sessions, users, type User } from "@/db/schema";
import { randomToken, sha256 } from "./crypto";

export const SESSION_COOKIE = "aoc_session";
const SESSION_DAYS = 30;

export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt });
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, userId));
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  // Gelegentlich abgelaufene Sitzungen aufräumen
  if (Math.random() < 0.05) await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

/** Aktueller Benutzer (pro Request gecacht). */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const user = rows[0]?.user ?? null;
  if (!user || user.status !== "active") return null;
  return user;
});

export const getHostProfileForUser = cache(async (userId: string) => {
  const [h] = await db.select().from(hostProfiles).where(eq(hostProfiles.userId, userId)).limit(1);
  return h ?? null;
});

async function currentPath() {
  const h = await headers();
  return h.get("x-aoc-path") ?? "/";
}

export async function requireUser(opts: { verified?: boolean } = {}): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/anmelden?next=${encodeURIComponent(await currentPath())}`);
  if (opts.verified && !user.emailVerifiedAt) redirect("/konto?hinweis=verifizieren");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin" && user.role !== "moderator") redirect("/");
  return user;
}

export function isAdmin(user: User | null) {
  return !!user && user.role === "admin";
}
export function isStaff(user: User | null) {
  return !!user && (user.role === "admin" || user.role === "moderator");
}

// ── Einmal-Tokens (E-Mail-Bestätigung, Login-Link, Passwort zurücksetzen) ──
const TTL: Record<"verify_email" | "magic_login" | "password_reset", number> = {
  verify_email: 48 * 60,
  magic_login: 20,
  password_reset: 60,
};

export async function issueAuthToken(userId: string, purpose: keyof typeof TTL): Promise<string> {
  const token = randomToken();
  await db.insert(authTokens).values({
    userId,
    purpose,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + TTL[purpose] * 60000),
  });
  return token;
}

/** Löst ein Token genau einmal ein (atomar). */
export async function consumeAuthToken(token: string, purpose: keyof typeof TTL): Promise<string | null> {
  if (!token || token.length > 200) return null;
  const rows = await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(authTokens.tokenHash, sha256(token)),
        eq(authTokens.purpose, purpose),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, new Date()),
      ),
    )
    .returning({ userId: authTokens.userId });
  return rows[0]?.userId ?? null;
}

export async function findUserByEmail(email: string) {
  const all = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  return all[0] ?? null;
}
