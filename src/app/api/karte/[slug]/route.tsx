import { and, asc, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/db";
import { occurrences } from "@/db/schema";
import { getOfferBySlug } from "@/lib/queries";
import { CARD_FORMATS, renderCard, type CardFormat } from "@/lib/share-card";
import { formatMoney } from "@/lib/money";
import { formatDayShort, formatTime } from "@/lib/time";
import { appUrl } from "@/config/brand";

/** Teilen-Karte aus echten Angebotsdaten (nur veröffentlichte Angebote). */
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const url = new URL(req.url);
  const format = (url.searchParams.get("format") ?? "og") as CardFormat;
  if (!(format in CARD_FORMATS)) return new Response("Bad format", { status: 400 });
  const row = await getOfferBySlug(slug);
  if (!row || row.offer.status !== "published") return new Response("Not found", { status: 404 });
  const { offer, place, cat, region } = row;
  const termin = url.searchParams.get("termin");
  const [occ] = await db
    .select()
    .from(occurrences)
    .where(
      and(
        eq(occurrences.offerId, offer.id),
        termin && /^[0-9a-f-]{36}$/.test(termin) ? eq(occurrences.id, termin) : gt(occurrences.startsAt, new Date()),
        inArray(occurrences.status, ["scheduled", "confirmed"]),
      ),
    )
    .orderBy(asc(occurrences.startsAt))
    .limit(1);
  const tz = region.timezone;
  const cents = occ?.priceCents ?? offer.priceCents;
  return renderCard(format, {
    title: offer.title,
    kicker: offer.type === "meetup" ? "Gemeinsam erleben · kostenlos" : cat.nameDe,
    when: occ ? `${formatDayShort(occ.startsAt, tz)} · ${formatTime(occ.startsAt, tz)} Uhr` : null,
    where: place.name,
    price: cents === 0 ? "Kostenlos" : `${formatMoney(cents, offer.currency)} p. P. · Bezahlung vor Ort`,
    image: offer.images[0]?.path,
    url: appUrl(`/erlebnis/${offer.slug}`).replace(/^https?:\/\//, "").replace(/^www\./, ""),
    demo: offer.isDemo,
  });
}
