import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { partnerLinks, partners, visitStats } from "@/db/schema";
import { appUrl } from "@/config/brand";

/**
 * Partnerlink: zählt den Aufruf als anonyme Tagessumme und leitet zum Ziel weiter.
 * Es wird kein Cookie gesetzt und keine IP gespeichert.
 */
export async function GET(_: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!/^[a-z0-9-]{2,60}$/.test(code)) return Response.redirect(appUrl("/erlebnisse"), 302);
  const [row] = await db
    .select({ link: partnerLinks })
    .from(partnerLinks)
    .innerJoin(partners, eq(partnerLinks.partnerId, partners.id))
    .where(and(eq(partnerLinks.code, code), eq(partnerLinks.active, true), eq(partners.status, "active")));
  if (!row) return Response.redirect(appUrl("/erlebnisse"), 302);
  try {
    await db
      .insert(visitStats)
      .values({ day: new Date().toISOString().slice(0, 10), source: `partner:${code}`, count: 1 })
      .onConflictDoUpdate({ target: [visitStats.day, visitStats.source], set: { count: sql`${visitStats.count} + 1` } });
  } catch {
    /* Statistik darf die Weiterleitung nie verhindern */
  }
  const target = row.link.targetPath.startsWith("/") && !row.link.targetPath.startsWith("//") ? row.link.targetPath : "/erlebnisse";
  return Response.redirect(appUrl(target), 302);
}
