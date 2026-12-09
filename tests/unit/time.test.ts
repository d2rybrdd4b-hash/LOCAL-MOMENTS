import { describe, expect, it } from "vitest";
import { addDaysLocal, addMonthsLocal, localParts, zonedToUtc } from "@/lib/time";
import { planOccurrences } from "@/lib/schedule";

const TZ = "Europe/Berlin";

describe("Zeitzonen & Sommerzeit", () => {
  it("rechnet Winter- und Sommerzeit korrekt um", () => {
    expect(zonedToUtc("2026-01-15", "09:00", TZ).toISOString()).toBe("2026-01-15T08:00:00.000Z");
    expect(zonedToUtc("2026-07-15", "09:00", TZ).toISOString()).toBe("2026-07-15T07:00:00.000Z");
  });
  it("verschiebt nicht existierende Zeit (Frühjahr, 02:30) nach vorne", () => {
    const d = zonedToUtc("2026-03-29", "02:30", TZ);
    expect(localParts(d, TZ).time).toBe("03:30");
  });
  it("wählt bei doppelter Zeit (Herbst, 02:30) die erste Instanz", () => {
    expect(zonedToUtc("2026-10-25", "02:30", TZ).toISOString()).toBe("2026-10-25T00:30:00.000Z");
  });
  it("wiederkehrende Termine bleiben über die Zeitumstellung um 9:00 Ortszeit", () => {
    const plan = planOccurrences({ date: "2026-10-20", startTime: "09:00", endTime: "11:00", repeat: "weekly", count: 3, timeZone: TZ });
    expect(plan.map((p) => localParts(p.startsAt, TZ).time)).toEqual(["09:00", "09:00", "09:00"]);
    expect(plan[1].startsAt.getTime() - plan[0].startsAt.getTime()).toBe(7 * 86400000 + 3600000); // 1 h mehr wegen Umstellung
  });
  it("Termine über Mitternacht enden am Folgetag", () => {
    const [p] = planOccurrences({ date: "2026-06-05", startTime: "21:00", endTime: "01:00", repeat: "none", count: 1, timeZone: TZ });
    expect((p.endsAt.getTime() - p.startsAt.getTime()) / 3600000).toBe(4);
  });
  it("begrenzt Wiederholungen auf 26", () => {
    expect(planOccurrences({ date: "2026-06-05", startTime: "10:00", endTime: "11:00", repeat: "biweekly", count: 99, timeZone: TZ })).toHaveLength(26);
  });
  it("Kalenderarithmetik", () => {
    expect(addDaysLocal("2026-02-28", 1)).toBe("2026-03-01");
    expect(addMonthsLocal("2026-01-31", 1)).toBe("2026-02-28");
  });
});
