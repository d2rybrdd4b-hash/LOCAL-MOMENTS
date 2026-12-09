import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { occurrences, offers, places, regions, reservations, type User } from "@/db/schema";
import { isStaff } from "./auth";
import { computeAvailability } from "./availability";
import { seatCounts } from "./booking";

/** Termin inkl. Teilnehmerliste – nur für Eigentümer oder Administration. */
export async function loadOwnOccurrence(user: User, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db
    .select({ occ: occurrences, offer: offers, place: places, region: regions })
    .from(occurrences)
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .innerJoin(places, eq(offers.placeId, places.id))
    .innerJoin(regions, eq(offers.regionId, regions.id))
    .where(eq(occurrences.id, id));
  if (!row) return null;
  if (row.offer.ownerUserId !== user.id && !isStaff(user)) return null;
  const list = await db.select().from(reservations).where(and(eq(reservations.occurrenceId, id))).orderBy(asc(reservations.createdAt));
  const counts = await seatCounts(db, id);
  return { ...row, reservations: list, avail: computeAvailability(row.occ, counts), counts };
}
