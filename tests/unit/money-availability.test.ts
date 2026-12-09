import { describe, expect, it } from "vitest";
import { formatMoney, parseMoneyToCents } from "@/lib/money";
import { computeAvailability } from "@/lib/availability";
import { activeFilterCount, filtersToQuery, parseFilters } from "@/lib/search-params";

describe("Geldbeträge", () => {
  it("parst deutsche und englische Schreibweisen in Cent", () => {
    expect(parseMoneyToCents("49")).toBe(4900);
    expect(parseMoneyToCents("49,5")).toBe(4950);
    expect(parseMoneyToCents("49.90 €")).toBe(4990);
  });
  it("lehnt ungültige Werte ab", () => {
    for (const v of ["", "-5", "abc", "1,234", "1e3", "999999"]) expect(parseMoneyToCents(v)).toBeNull();
  });
  it("formatiert ohne unnötige Nachkommastellen", () => {
    expect(formatMoney(6900).replace(/\s/g, " ")).toBe("69 €");
    expect(formatMoney(4950).replace(/\s/g, " ")).toBe("49,50 €");
  });
});

describe("Verfügbarkeit", () => {
  const now = new Date("2026-06-01T10:00:00Z");
  const base = { startsAt: new Date("2026-06-10T08:00:00Z"), bookingDeadline: new Date("2026-06-10T06:00:00Z"), decisionDeadline: new Date("2026-06-09T08:00:00Z"), minParticipants: 4, maxParticipants: 10, guaranteed: false, status: "scheduled" as const };
  it("zählt gehaltene Plätze mit, aber nicht für die Mindestzahl", () => {
    const a = computeAvailability(base, { activeSeats: 3, heldSeats: 2 }, now);
    expect(a.free).toBe(5);
    expect(a.missingForMin).toBe(1);
    expect(a.executionState).toBe("open");
  });
  it("wenige Plätze nur bei echter Knappheit", () => {
    expect(computeAvailability(base, { activeSeats: 2, heldSeats: 0 }, now).bookingState).toBe("available");
    expect(computeAvailability(base, { activeSeats: 8, heldSeats: 0 }, now).bookingState).toBe("few");
    expect(computeAvailability(base, { activeSeats: 10, heldSeats: 0 }, now).bookingState).toBe("full");
  });
  it("Buchungsschluss und Vergangenheit", () => {
    expect(computeAvailability(base, { activeSeats: 0, heldSeats: 0 }, new Date("2026-06-10T07:00:00Z")).bookable).toBe(false);
    expect(computeAvailability(base, { activeSeats: 0, heldSeats: 0 }, new Date("2026-06-11T07:00:00Z")).bookingState).toBe("past");
  });
  it("bestätigt bleibt bestätigt, auch unter der Mindestzahl", () => {
    expect(computeAvailability({ ...base, status: "confirmed" }, { activeSeats: 1, heldSeats: 0 }, now).executionState).toBe("confirmed");
  });
  it("garantierte Termine", () => {
    expect(computeAvailability({ ...base, guaranteed: true }, { activeSeats: 0, heldSeats: 0 }, now).executionState).toBe("guaranteed");
  });
});

describe("Filter in der URL", () => {
  it("validiert und begrenzt Eingaben", () => {
    const f = parseFilters({ ort: "Füssen<script>", radius: "25", datum: "2026-13-99x", kat: "wandern-berge", personen: "3", view: "karte" });
    expect(f.ort).toBeUndefined();
    expect(f.radius).toBe(25);
    expect(f.datum).toBeUndefined();
    expect(f.view).toBe("karte");
  });
  it("Rundreise: Filter bleiben beim Ansichtswechsel erhalten", () => {
    const f = parseFilters({ ort: "fuessen", radius: "10", preis: "kostenlos", familie: "1" });
    const again = parseFilters(Object.fromEntries(new URLSearchParams(filtersToQuery(f))));
    expect(again).toEqual(f);
    expect(activeFilterCount(f)).toBeGreaterThan(0);
  });
});
