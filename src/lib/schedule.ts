import { addDaysLocal, zonedToUtc } from "./time";

export type Repeat = "none" | "weekly" | "biweekly";

/**
 * Plant (wiederkehrende) Termine in lokaler Zeit. Jede Instanz wird separat in UTC umgerechnet,
 * damit "jeden Samstag 9:00" auch über die Zeitumstellung hinweg 9:00 Ortszeit bleibt.
 */
export function planOccurrences(input: { date: string; startTime: string; endTime: string; repeat: Repeat; count: number; timeZone: string }) {
  const n = input.repeat === "none" ? 1 : Math.max(1, Math.min(26, Math.floor(input.count)));
  const step = input.repeat === "biweekly" ? 14 : 7;
  const overnight = input.endTime <= input.startTime;
  const out: { startsAt: Date; endsAt: Date }[] = [];
  for (let i = 0; i < n; i++) {
    const d = addDaysLocal(input.date, i * step);
    const startsAt = zonedToUtc(d, input.startTime, input.timeZone);
    const endsAt = zonedToUtc(overnight ? addDaysLocal(d, 1) : d, input.endTime, input.timeZone);
    out.push({ startsAt, endsAt });
  }
  return out;
}

/** Fristen relativ zum Beginn (Stunden vorher). */
export function deadlineBefore(start: Date, hours: number) {
  return new Date(start.getTime() - hours * 3600000);
}
