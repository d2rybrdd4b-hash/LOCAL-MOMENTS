import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { consumeAuthToken } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function GET(req: NextRequest) {
  const userId = await consumeAuthToken(req.nextUrl.searchParams.get("token") ?? "", "verify_email");
  if (!userId) return NextResponse.redirect(new URL("/konto?bestaetigt=0", req.url));
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
  return NextResponse.redirect(new URL("/konto?bestaetigt=1", req.url));
}
