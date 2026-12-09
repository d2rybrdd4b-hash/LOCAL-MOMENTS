import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { occurrences, offers, questions, reservations } from "@/db/schema";
import { computeAvailability } from "./availability";
import { seatMap } from "./queries";

export type OwnOccurrence = Awaited<ReturnType<typeof ownOccurrences>>[number];

/** Termine aller eigenen Angebote (unabhängig vom Veröffentlichungsstatus). */
export async function ownOccurrences(userId: string, opts: { from?: Date; to?: Date; offerId?: string; includeCancelled?: boolean; order?: "asc" | "desc"; limit?: number } = {}) {
  const now = new Date();
  const rows = await db
    .select({ occ: occurrences, offer: offers })
    .from(occurrences)
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .where(
      and(
        eq(offers.ownerUserId, userId),
        opts.from ? gte(occurrences.startsAt, opts.from) : undefined,
        opts.to ? lt(occurrences.startsAt, opts.to) : undefined,
        opts.offerId ? eq(offers.id, opts.offerId) : undefined,
        opts.includeCancelled ? undefined : inArray(occurrences.status, ["scheduled", "confirmed", "completed"]),
      ),
    )
    .orderBy(opts.order === "desc" ? desc(occurrences.startsAt) : asc(occurrences.startsAt))
    .limit(opts.limit ?? 500);
  const seats = await seatMap(rows.map((r) => r.occ.id), now);
  return rows.map((r) => {
    const s = seats.get(r.occ.id) ?? { activeSeats: 0, heldSeats: 0 };
    return { ...r, seats: s, avail: computeAvailability(r.occ, s, now) };
  });
}

export async function ownOffers(userId: string) {
  return db.select().from(offers).where(eq(offers.ownerUserId, userId)).orderBy(desc(offers.updatedAt));
}

export async function openQuestionCount(userId: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(questions)
    .innerJoin(offers, eq(questions.offerId, offers.id))
    .where(and(eq(offers.ownerUserId, userId), sql`${questions.answer} is null`, eq(questions.hidden, false)));
  return Number(r?.n ?? 0);
}

/** Reservierungen auf eigene Termine. */
export async function ownReservations(userId: string, opts: { from?: Date; to?: Date; limit?: number; statuses?: ("active" | "pending_verification" | "cancelled" | "expired")[] } = {}) {
  return db
    .select({ r: reservations, occ: occurrences, offer: offers })
    .from(reservations)
    .innerJoin(occurrences, eq(reservations.occurrenceId, occurrences.id))
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .where(
      and(
        eq(offers.ownerUserId, userId),
        opts.from ? gte(occurrences.startsAt, opts.from) : undefined,
        opts.to ? lt(occurrences.startsAt, opts.to) : undefined,
        inArray(reservations.status, opts.statuses ?? ["active", "pending_verification"]),
      ),
    )
    .orderBy(asc(occurrences.startsAt), desc(reservations.createdAt))
    .limit(opts.limit ?? 500);
}
