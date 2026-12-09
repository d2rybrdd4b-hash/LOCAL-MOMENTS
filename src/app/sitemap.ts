import type { MetadataRoute } from "next";
import { and, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/db";
import { hostProfiles, occurrences, offers, places } from "@/db/schema";
import { appUrl } from "@/config/brand";

// Inhalte ändern sich laufend – stündlich neu erzeugen statt beim Build einfrieren.
export const revalidate = 3600;
import { distanceKm } from "@/lib/search-params";

/** Sitemap: nur echte, veröffentlichte Inhalte; keine Demo-Daten, keine leeren Ortsseiten. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const statics = ["", "/erlebnisse", "/treffen", "/gastgeber-werden", "/partner", "/ueber-uns", "/kontakt", "/impressum", "/datenschutz", "/teilnahmebedingungen", "/gastgeberbedingungen", "/stornierung", "/richtlinien", "/treffen/neu"];
  const offerRows = await db.select().from(offers).where(and(eq(offers.status, "published"), eq(offers.isDemo, false)));
  const upcoming = await db
    .select({ offerId: occurrences.offerId })
    .from(occurrences)
    .where(and(gt(occurrences.startsAt, now), inArray(occurrences.status, ["scheduled", "confirmed"])));
  const active = new Set(upcoming.map((u) => u.offerId));
  const hosts = await db.select().from(hostProfiles).where(and(eq(hostProfiles.status, "approved"), eq(hostProfiles.isDemo, false)));
  const placeRows = await db.select().from(places);
  const activeOffers = offerRows.filter((o) => active.has(o.id));
  const placesWithOffers = placeRows.filter((p) => activeOffers.filter((o) => distanceKm(p.lat, p.lng, o.lat, o.lng) <= 15).length >= 2);
  return [
    ...statics.map((p) => ({ url: appUrl(p || "/"), changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.5 })),
    ...activeOffers.map((o) => ({ url: appUrl(`/erlebnis/${o.slug}`), lastModified: o.updatedAt, changeFrequency: "daily" as const, priority: 0.8 })),
    ...hosts.map((h) => ({ url: appUrl(`/gastgeber/${h.slug}`), lastModified: h.updatedAt, priority: 0.6 })),
    ...placesWithOffers.map((p) => ({ url: appUrl(`/orte/${p.slug}`), changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
