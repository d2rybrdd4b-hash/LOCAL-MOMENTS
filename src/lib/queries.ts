import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import {
  categories,
  hostProfiles,
  occurrences,
  offers,
  places,
  regions,
  reservations,
  siteSettings,
  users,
  type Occurrence,
} from "@/db/schema";
import { brand } from "@/config/brand";
import { computeAvailability, type Availability } from "./availability";
import { distanceKm, type Filters } from "./search-params";
import { addDaysLocal, localParts, startOfLocalDay, weekdayOf } from "./time";

export const getDefaultRegion = cache(async () => {
  const [r] = await db.select().from(regions).where(eq(regions.slug, brand.defaultRegionSlug));
  return r ?? null;
});

export const getCategories = cache(async () =>
  db.select().from(categories).where(eq(categories.active, true)).orderBy(asc(categories.sortOrder)),
);

export const getPlaces = cache(async () => db.select().from(places).orderBy(asc(places.name)));

export type OccurrenceCard = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  priceCents: number;
  currency: string;
  minParticipants: number;
  maxParticipants: number;
  guaranteed: boolean;
  status: Occurrence["status"];
  decisionDeadline: Date | null;
  avail: Availability;
  offer: {
    id: string;
    slug: string;
    title: string;
    shortDescription: string;
    type: "experience" | "meetup";
    images: { path: string; alt: string; illustrative?: boolean }[];
    setting: "indoor" | "outdoor" | "mixed";
    familyFriendly: boolean;
    rainSuitable: boolean;
    languages: string[];
    isDemo: boolean;
    lat: number;
    lng: number;
    createdAt: Date;
  };
  place: { slug: string; name: string };
  category: { slug: string; nameDe: string; nameEn: string; icon: string };
  organizer: { name: string; tagline: string | null; slug: string | null; verified: boolean; avatarPath: string | null };
  distanceKm: number | null;
};

/** Belegte Plätze je Termin (aktiv + gültig gehalten). */
export async function seatMap(ids: string[], now = new Date()) {
  if (ids.length === 0) return new Map<string, { activeSeats: number; heldSeats: number }>();
  const rows = await db
    .select({
      id: reservations.occurrenceId,
      active: sql<number>`coalesce(sum(${reservations.seats}) filter (where ${reservations.status} = 'active'), 0)::int`,
      held: sql<number>`coalesce(sum(${reservations.seats}) filter (where ${reservations.status} = 'pending_verification' and ${reservations.holdExpiresAt} > ${now}), 0)::int`,
    })
    .from(reservations)
    .where(inArray(reservations.occurrenceId, ids))
    .groupBy(reservations.occurrenceId);
  return new Map(rows.map((r) => [r.id, { activeSeats: Number(r.active), heldSeats: Number(r.held) }]));
}

/** Datumsfenster eines Filters in der Zeitzone der Region. */
export function dateWindow(f: Filters, tz: string, now = new Date()): { from: Date; to: Date } {
  const today = localParts(now, tz).date;
  const day = (d: string) => startOfLocalDay(d, tz);
  switch (f.datum) {
    case "heute":
      return { from: now, to: day(addDaysLocal(today, 1)) };
    case "morgen":
      return { from: day(addDaysLocal(today, 1)), to: day(addDaysLocal(today, 2)) };
    case "wochenende": {
      const wd = weekdayOf(today); // 0 = So
      const sat = wd === 0 ? addDaysLocal(today, -1) : addDaysLocal(today, (6 - wd + 7) % 7);
      const from = day(sat) > now ? day(sat) : now;
      return { from, to: day(addDaysLocal(sat, 2)) };
    }
    case "woche": {
      const wd = weekdayOf(today);
      const untilMonday = wd === 0 ? 1 : 8 - wd;
      return { from: now, to: day(addDaysLocal(today, untilMonday)) };
    }
    case undefined:
      return { from: now, to: day(addDaysLocal(today, 90)) };
    default: {
      const from = day(f.datum);
      return { from: from > now ? from : now, to: day(addDaysLocal(f.datum, 1)) };
    }
  }
}

type SearchOpts = { from?: Date; to?: Date; limit?: number; includeCancelled?: boolean; offerIds?: string[]; hostId?: string; ownerUserId?: string };

export async function searchOccurrences(f: Filters, opts: SearchOpts = {}, now = new Date()): Promise<OccurrenceCard[]> {
  const region = await getDefaultRegion();
  if (!region) return [];
  const win = opts.from && opts.to ? { from: opts.from, to: opts.to } : dateWindow(f, region.timezone, now);
  const cats = await getCategories();
  const cat = f.kat ? cats.find((c) => c.slug === f.kat) : undefined;

  const conds = [
    eq(offers.status, "published"),
    gte(occurrences.startsAt, win.from),
    lt(occurrences.startsAt, win.to),
    opts.includeCancelled ? undefined : ne(occurrences.status, "cancelled"),
    ne(occurrences.status, "completed"),
    cat ? eq(offers.categoryId, cat.id) : f.kat ? sql`false` : undefined,
    f.typ === "treffen" ? eq(offers.type, "meetup") : f.typ === "erlebnis" ? eq(offers.type, "experience") : undefined,
    f.preis === "kostenlos" ? eq(occurrences.priceCents, 0) : f.preis === "kostenpflichtig" ? sql`${occurrences.priceCents} > 0` : undefined,
    f.maxpreis !== undefined ? sql`${occurrences.priceCents} <= ${Math.round(f.maxpreis * 100)}` : undefined,
    f.art === "indoor" ? inArray(offers.setting, ["indoor", "mixed"]) : f.art === "outdoor" ? inArray(offers.setting, ["outdoor", "mixed"]) : undefined,
    f.familie ? eq(offers.familyFriendly, true) : undefined,
    f.regen ? eq(offers.rainSuitable, true) : undefined,
    f.sprache ? sql`${f.sprache} = any(${offers.languages})` : undefined,
    f.bestaetigt ? eq(occurrences.status, "confirmed") : undefined,
    f.q
      ? sql`(${offers.title} ilike ${"%" + f.q + "%"} or ${offers.shortDescription} ilike ${"%" + f.q + "%"} or ${places.name} ilike ${"%" + f.q + "%"} or ${hostProfiles.displayName} ilike ${"%" + f.q + "%"})`
      : undefined,
    opts.offerIds ? inArray(offers.id, opts.offerIds) : undefined,
    opts.hostId ? eq(offers.hostId, opts.hostId) : undefined,
    opts.ownerUserId ? eq(offers.ownerUserId, opts.ownerUserId) : undefined,
  ];

  const rows = await db
    .select({ occ: occurrences, offer: offers, place: places, cat: categories, host: hostProfiles, ownerName: users.name })
    .from(occurrences)
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .innerJoin(places, eq(offers.placeId, places.id))
    .innerJoin(categories, eq(offers.categoryId, categories.id))
    .innerJoin(users, eq(offers.ownerUserId, users.id))
    .leftJoin(hostProfiles, eq(offers.hostId, hostProfiles.id))
    .where(and(...conds))
    .orderBy(asc(occurrences.startsAt))
    .limit(opts.limit ? opts.limit * 4 : 400);

  // Referenzpunkt für die Umkreissuche
  let ref: { lat: number; lng: number } | null = null;
  if (f.lat !== undefined && f.lng !== undefined) ref = { lat: f.lat, lng: f.lng };
  else if (f.ort) {
    const [p] = await db.select().from(places).where(eq(places.slug, f.ort));
    if (p) ref = { lat: p.lat, lng: p.lng };
  }
  const radius = f.radius ?? (ref ? 25 : undefined);

  const seats = await seatMap(rows.map((r) => r.occ.id), now);
  const out: OccurrenceCard[] = [];
  for (const r of rows) {
    const avail = computeAvailability(r.occ, seats.get(r.occ.id) ?? { activeSeats: 0, heldSeats: 0 }, now);
    const dist = ref ? distanceKm(ref.lat, ref.lng, r.offer.lat, r.offer.lng) : null;
    if (radius !== undefined && dist !== null && dist > radius) continue;
    if (f.frei && !avail.bookable) continue;
    if (f.personen && avail.free < f.personen) continue;
    out.push({
      id: r.occ.id,
      startsAt: r.occ.startsAt,
      endsAt: r.occ.endsAt,
      priceCents: r.occ.priceCents,
      currency: r.occ.currency,
      minParticipants: r.occ.minParticipants,
      maxParticipants: r.occ.maxParticipants,
      guaranteed: r.occ.guaranteed,
      status: r.occ.status,
      decisionDeadline: r.occ.decisionDeadline,
      avail,
      offer: {
        id: r.offer.id,
        slug: r.offer.slug,
        title: r.offer.title,
        shortDescription: r.offer.shortDescription,
        type: r.offer.type,
        images: r.offer.images,
        setting: r.offer.setting,
        familyFriendly: r.offer.familyFriendly,
        rainSuitable: r.offer.rainSuitable,
        languages: r.offer.languages,
        isDemo: r.offer.isDemo,
        lat: r.offer.lat,
        lng: r.offer.lng,
        createdAt: r.offer.createdAt,
      },
      place: { slug: r.place.slug, name: r.place.name },
      category: { slug: r.cat.slug, nameDe: r.cat.nameDe, nameEn: r.cat.nameEn, icon: r.cat.icon },
      organizer: r.host
        ? { name: r.host.displayName, tagline: r.host.tagline, slug: r.host.status === "approved" ? r.host.slug : null, verified: r.host.status === "approved", avatarPath: r.host.avatarPath }
        : { name: firstName(r.ownerName), tagline: "Privates Treffen", slug: null, verified: false, avatarPath: null },
      distanceKm: dist,
    });
    if (opts.limit && out.length >= opts.limit) break;
  }
  return out;
}

/** Private Organisatoren werden nur mit Vornamen angezeigt (Datensparsamkeit). */
export function firstName(name: string) {
  return name.split(" ")[0];
}

/** Ein Termin pro Angebot (der nächste) – für Kartenraster auf der Startseite. */
export function onePerOffer(list: OccurrenceCard[]): OccurrenceCard[] {
  const seen = new Set<string>();
  return list.filter((o) => (seen.has(o.offer.id) ? false : (seen.add(o.offer.id), true)));
}

export async function getOfferBySlug(slug: string) {
  const [row] = await db
    .select({ offer: offers, place: places, cat: categories, host: hostProfiles, owner: users, region: regions })
    .from(offers)
    .innerJoin(places, eq(offers.placeId, places.id))
    .innerJoin(categories, eq(offers.categoryId, categories.id))
    .innerJoin(users, eq(offers.ownerUserId, users.id))
    .innerJoin(regions, eq(offers.regionId, regions.id))
    .leftJoin(hostProfiles, eq(offers.hostId, hostProfiles.id))
    .where(eq(offers.slug, slug));
  return row ?? null;
}

export async function getOfferOccurrences(offerId: string, now = new Date()) {
  const occ = await db
    .select()
    .from(occurrences)
    .where(and(eq(occurrences.offerId, offerId), gte(occurrences.endsAt, now)))
    .orderBy(asc(occurrences.startsAt))
    .limit(30);
  const seats = await seatMap(occ.map((o) => o.id), now);
  return occ.map((o) => ({ ...o, avail: computeAvailability(o, seats.get(o.id) ?? { activeSeats: 0, heldSeats: 0 }, now) }));
}

export async function getFeaturedHosts() {
  const [setting] = await db.select().from(siteSettings).where(eq(siteSettings.key, "featured_hosts"));
  const ids = (setting?.value as string[] | undefined) ?? [];
  const list = await db
    .select({ host: hostProfiles, place: places })
    .from(hostProfiles)
    .leftJoin(places, eq(hostProfiles.placeId, places.id))
    .where(and(eq(hostProfiles.status, "approved"), ids.length ? inArray(hostProfiles.id, ids) : undefined))
    .orderBy(desc(hostProfiles.approvedAt))
    .limit(8);
  return ids.length ? ids.map((id) => list.find((h) => h.host.id === id)).filter((x): x is (typeof list)[number] => !!x) : list;
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const [s] = await db.select().from(siteSettings).where(eq(siteSettings.key, key));
  return (s?.value as T) ?? fallback;
}
