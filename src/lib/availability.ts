/**
 * Reine Funktionen zur Verfügbarkeit und zum Durchführungsstatus eines Termins.
 * Alle Angaben entstehen ausschließlich aus den gespeicherten Reservierungen –
 * keine künstliche Verknappung.
 */

export type OccurrenceLike = {
  status: "scheduled" | "confirmed" | "cancelled" | "completed";
  startsAt: Date;
  bookingDeadline: Date;
  decisionDeadline: Date | null;
  minParticipants: number;
  maxParticipants: number;
  guaranteed: boolean;
};

export type SeatCounts = {
  /** Plätze aus E-Mail-bestätigten, aktiven Reservierungen */
  activeSeats: number;
  /** Plätze, die während der E-Mail-Bestätigung kurz gehalten werden */
  heldSeats: number;
};

export type BookingState = "cancelled" | "completed" | "past" | "closed" | "full" | "few" | "available";
export type ExecutionState = "cancelled" | "guaranteed" | "confirmed" | "min_reached" | "open";

export type Availability = {
  taken: number;
  free: number;
  activeSeats: number;
  bookingState: BookingState;
  executionState: ExecutionState;
  bookable: boolean;
  /** Wie viele Plätze noch bis zur Mindestteilnehmerzahl fehlen (0 = erreicht) */
  missingForMin: number;
};

/** "Wenige Plätze" ab höchstens 3 freien Plätzen bzw. ≤ 25 % der Kapazität. */
export function isFew(free: number, max: number) {
  return free > 0 && (free <= 3 || free / max <= 0.25);
}

export function computeAvailability(o: OccurrenceLike, c: SeatCounts, now = new Date()): Availability {
  const taken = c.activeSeats + c.heldSeats;
  const free = Math.max(0, o.maxParticipants - taken);
  const missingForMin = Math.max(0, o.minParticipants - c.activeSeats);

  let executionState: ExecutionState;
  if (o.status === "cancelled") executionState = "cancelled";
  else if (o.status === "confirmed" || o.status === "completed") executionState = o.guaranteed ? "guaranteed" : "confirmed";
  else if (o.guaranteed) executionState = "guaranteed";
  else if (missingForMin === 0) executionState = "min_reached";
  else executionState = "open";

  let bookingState: BookingState;
  if (o.status === "cancelled") bookingState = "cancelled";
  else if (o.status === "completed") bookingState = "completed";
  else if (o.startsAt <= now) bookingState = "past";
  else if (o.bookingDeadline <= now) bookingState = "closed";
  else if (free === 0) bookingState = "full";
  else if (isFew(free, o.maxParticipants)) bookingState = "few";
  else bookingState = "available";

  return {
    taken,
    free,
    activeSeats: c.activeSeats,
    bookingState,
    executionState,
    bookable: bookingState === "available" || bookingState === "few",
    missingForMin,
  };
}
