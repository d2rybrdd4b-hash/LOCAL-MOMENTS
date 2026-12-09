import { sql } from "drizzle-orm";
import { db } from "@/db";
import { visitStats } from "@/db/schema";

export async function POST(req: Request) {
  try {
    const body = JSON.parse((await req.text()).slice(0, 500));
    const raw = String(body?.source ?? "direct");
    const source = /^(direct|ref:[a-z0-9.-]{1,80}|utm:[\w.-]{1,40})$/i.test(raw) ? raw.toLowerCase() : "other";
    await db
      .insert(visitStats)
      .values({ day: new Date().toISOString().slice(0, 10), source, count: 1 })
      .onConflictDoUpdate({ target: [visitStats.day, visitStats.source], set: { count: sql`${visitStats.count} + 1` } });
  } catch {
    /* Statistik darf nie stören */
  }
  return new Response(null, { status: 204 });
}
