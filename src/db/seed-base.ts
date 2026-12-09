/**
 * Stammdaten, die auch im Produktivsystem benötigt werden: Region, Orte, Kategorien.
 * Idempotent – kann gefahrlos mehrfach ausgeführt werden.
 */
import { eq } from "drizzle-orm";
import type { DB } from "./index";
import { categories, places, regions } from "./schema";

export const ALLGAEU_PLACES: { slug: string; name: string; plz: string[]; lat: number; lng: number; intro?: string }[] = [
  { slug: "fuessen", name: "Füssen", plz: ["87629"], lat: 47.5696, lng: 10.7004, intro: "Die romantische Altstadt am Lech, umgeben von Seen und Bergen – Ausgangspunkt für Genuss, Kultur und Bewegung im Ostallgäu." },
  { slug: "pfronten", name: "Pfronten", plz: ["87459"], lat: 47.5833, lng: 10.55, intro: "Dreizehn Ortsteile zwischen Breitenberg und Falkenstein – ideal für Bergsport, Sonnenaufgänge und Handwerk." },
  { slug: "schwangau", name: "Schwangau", plz: ["87645"], lat: 47.577, lng: 10.733, intro: "Zwischen Forggensee und Tegelberg: Natur, Sport und weite Blicke über das Ostallgäu." },
  { slug: "seeg", name: "Seeg", plz: ["87637"], lat: 47.653, lng: 10.608, intro: "Ruhiges Dorf mit Moorlandschaften, Weihern und traditionellem Handwerk." },
  { slug: "lengenwang", name: "Lengenwang", plz: ["87663"], lat: 47.697, lng: 10.603 },
  { slug: "marktoberdorf", name: "Marktoberdorf", plz: ["87616"], lat: 47.779, lng: 10.617, intro: "Kreisstadt des Ostallgäus mit Kunst, Musik und lebendiger Vereinskultur." },
  { slug: "kaufbeuren", name: "Kaufbeuren", plz: ["87600"], lat: 47.88, lng: 10.622, intro: "Historische Stadt an der Wertach – kreativ, jung und voller kleiner Werkstätten." },
  { slug: "kempten", name: "Kempten (Allgäu)", plz: ["87435", "87437", "87439"], lat: 47.7267, lng: 10.3139, intro: "Die größte Stadt des Allgäus: Kaffeeröstereien, Spieleabende, Kultur und Sport." },
  { slug: "nesselwang", name: "Nesselwang", plz: ["87484"], lat: 47.623, lng: 10.5 },
  { slug: "wertach", name: "Wertach", plz: ["87497"], lat: 47.603, lng: 10.411 },
  { slug: "oberstdorf", name: "Oberstdorf", plz: ["87561"], lat: 47.4097, lng: 10.2797 },
  { slug: "sonthofen", name: "Sonthofen", plz: ["87527"], lat: 47.5148, lng: 10.2826 },
  { slug: "immenstadt", name: "Immenstadt", plz: ["87509"], lat: 47.56, lng: 10.219 },
  { slug: "bad-hindelang", name: "Bad Hindelang", plz: ["87541"], lat: 47.505, lng: 10.372 },
  { slug: "oberstaufen", name: "Oberstaufen", plz: ["87534"], lat: 47.555, lng: 10.023 },
  { slug: "memmingen", name: "Memmingen", plz: ["87700"], lat: 47.984, lng: 10.181 },
];

export const CATEGORIES = [
  { slug: "wandern-berge", nameDe: "Wandern & Berge", nameEn: "Hiking & mountains", icon: "mountain", sortOrder: 10 },
  { slug: "sport-bewegung", nameDe: "Sport & Bewegung", nameEn: "Sport & movement", icon: "bike", sortOrder: 20 },
  { slug: "genuss-kulinarik", nameDe: "Genuss & Kulinarik", nameEn: "Food & cuisine", icon: "utensils", sortOrder: 30 },
  { slug: "wein-getraenke", nameDe: "Wein & Getränke", nameEn: "Wine & drinks", icon: "wine", sortOrder: 40 },
  { slug: "handwerk-manufaktur", nameDe: "Handwerk & Manufaktur", nameEn: "Crafts & making", icon: "hammer", sortOrder: 50 },
  { slug: "kreativitaet-kunst", nameDe: "Kreativität & Kunst", nameEn: "Creativity & art", icon: "palette", sortOrder: 60 },
  { slug: "musik-kultur", nameDe: "Musik & Kultur", nameEn: "Music & culture", icon: "music", sortOrder: 70 },
  { slug: "familie-kinder", nameDe: "Familie & Kinder", nameEn: "Family & kids", icon: "baby", sortOrder: 80 },
  // Abenteuer (Klettern, Canyoning …) nur durch freigegebene professionelle Gastgeber
  { slug: "natur-abenteuer", nameDe: "Natur & Abenteuer", nameEn: "Nature & adventure", icon: "trees", sortOrder: 90, requiresProfessional: true },
  { slug: "spiele-gemeinschaft", nameDe: "Spiele & Gemeinschaft", nameEn: "Games & community", icon: "dices", sortOrder: 100 },
  { slug: "entspannung", nameDe: "Entspannung", nameEn: "Relaxation", icon: "flower", sortOrder: 110 },
  { slug: "wissen-lernen", nameDe: "Wissen & Lernen", nameEn: "Learning", icon: "book", sortOrder: 120 },
  { slug: "sonstiges", nameDe: "Sonstiges", nameEn: "Other", icon: "sparkles", sortOrder: 200 },
];

export async function seedBase(db: DB) {
  let [region] = await db.select().from(regions).where(eq(regions.slug, "allgaeu"));
  if (!region) {
    [region] = await db
      .insert(regions)
      .values({
        slug: "allgaeu",
        name: "Allgäu",
        countryCode: "DE",
        timezone: "Europe/Berlin",
        currency: "EUR",
        defaultLocale: "de",
        centerLat: 47.66,
        centerLng: 10.45,
        boundsSouth: 47.36,
        boundsWest: 9.95,
        boundsNorth: 48.03,
        boundsEast: 10.95,
      })
      .returning();
  }
  for (const p of ALLGAEU_PLACES) {
    await db
      .insert(places)
      .values({ regionId: region.id, slug: p.slug, name: p.name, postalCodes: p.plz, lat: p.lat, lng: p.lng, intro: p.intro ?? null })
      .onConflictDoNothing();
  }
  for (const c of CATEGORIES) {
    await db.insert(categories).values({ ...c, requiresProfessional: c.requiresProfessional ?? false }).onConflictDoNothing();
  }
  return region;
}
