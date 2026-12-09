import { NextResponse, type NextRequest } from "next/server";
import { consumeAuthToken, createSession } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, isNull, and } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const next = req.nextUrl.searchParams.get("next") ?? "/konto";
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/konto";
  const userId = await consumeAuthToken(token, "magic_login");
  if (!userId) return NextResponse.redirect(new URL("/anmelden?fehler=link", req.url));
  // Ein Login-Link beweist den Zugriff auf das Postfach → E-Mail gilt als bestätigt
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)));
  await createSession(userId);
  return NextResponse.redirect(new URL(safe, req.url));
}
