import { and, asc, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/db";
import { occurrences, offers, places } from "@/db/schema";
import { formatMoney } from "@/lib/money";
import { formatDayShort, formatTime } from "@/lib/time";

/** Liefert Anzeigedaten zu gemerkten Angeboten (nichts wird gespeichert). */
export async function POST(req: Request) {
  let slugs: string[] = [];
  try {
    const body = JSON.parse((await req.text()).slice(0, 20000));
    slugs = (Array.isArray(body?.slugs) ? body.slugs : []).filter((s: unknown): s is string => typeof s === "string" && /^[a-z0-9-]{1,100}$/.test(s)).slice(0, 100);
  } catch {
    return Response.json({ items: [] });
  }
  if (!slugs.length) return Response.json({ items: [] });
  const rows = await db.select({ o: offers, place: places.name }).from(offers).innerJoin(places, eq(offers.placeId, places.id)).where(and(inArray(offers.slug, slugs), eq(offers.status, "published")));
  const items: { slug: string; [k: string]: unknown }[] = [];
  for (const { o, place } of rows) {
    const [next] = await db.select().from(occurrences).where(and(eq(occurrences.offerId, o.id), gt(occurrences.startsAt, new Date()), inArray(occurrences.status, ["scheduled", "confirmed"]))).orderBy(asc(occurrences.startsAt)).limit(1);
    items.push({
      slug: o.slug,
      title: o.title,
      image: o.images[0] ?? null,
      place,
      next: next ? `${formatDayShort(next.startsAt, "Europe/Berlin")}, ${formatTime(next.startsAt, "Europe/Berlin")}` : null,
      price: (next?.priceCents ?? o.priceCents) === 0 ? "kostenlos" : formatMoney(next?.priceCents ?? o.priceCents, o.currency),
      demo: o.isDemo,
    });
  }
  return Response.json({ items: slugs.map((s) => items.find((i) => i.slug === s)).filter(Boolean) }, { headers: { "Cache-Control": "no-store" } });
}
