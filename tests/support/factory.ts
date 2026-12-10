import { sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, hostProfiles, occurrences, offers, places, regions, users } from "@/db/schema";

let n = 0;
export async function resetDb() {
  await db.execute(sql`truncate table users, regions, categories, notifications, audit_logs, rate_limits, consents, reports, partners, visit_stats, site_settings, legal_documents, legal_acceptances restart identity cascade`);
}

export async function makeWorld() {
  n++;
  const [region] = await db.insert(regions).values({
    slug: `r${n}`, name: "Allgäu", centerLat: 47.6, centerLng: 10.6, boundsSouth: 47.3, boundsWest: 9.9, boundsNorth: 48.0, boundsEast: 11.0,
  }).returning();
  const [place] = await db.insert(places).values({ regionId: region.id, slug: `fuessen-${n}`, name: "Füssen", lat: 47.57, lng: 10.7, postalCodes: ["87629"] }).returning();
  const [cat] = await db.insert(categories).values({ slug: `wein-${n}`, nameDe: "Wein", nameEn: "Wine" }).returning();
  const [owner] = await db.insert(users).values({ email: `host${n}@test.de`, name: "Host", emailVerifiedAt: new Date() }).returning();
  const [host] = await db.insert(hostProfiles).values({ userId: owner.id, slug: `host-${n}`, displayName: "Sommelier Test", status: "approved" }).returning();
  const [offer] = await db.insert(offers).values({
    type: "experience", slug: `weinabend-${n}`, ownerUserId: owner.id, hostId: host.id, regionId: region.id, placeId: place.id, categoryId: cat.id,
    title: "Weinabend", shortDescription: "kurz", description: "lang", priceCents: 4900, meetingPoint: "Vinothek", lat: 47.57, lng: 10.7,
    durationMinutes: 150, status: "published",
  }).returning();
  return { region, place, cat, owner, host, offer };
}

export async function makeOccurrence(offerId: string, opts: Partial<typeof occurrences.$inferInsert> = {}) {
  const start = new Date(Date.now() + 7 * 86400000);
  const [occ] = await db.insert(occurrences).values({
    offerId, startsAt: start, endsAt: new Date(start.getTime() + 2.5 * 3600000), priceCents: 4900, minParticipants: 6, maxParticipants: 10,
    bookingDeadline: new Date(start.getTime() - 3600000), decisionDeadline: new Date(start.getTime() - 48 * 3600000), ...opts,
  }).returning();
  return occ;
}
