/**
 * Zeitzonen-Hilfen ohne externe Bibliothek.
 * Termine werden als UTC gespeichert; Eingabe & Anzeige erfolgen in der Zeitzone der Region.
 */

/** Offset (in Minuten) der Zeitzone zum UTC-Zeitpunkt `date`. */
export function tzOffsetMinutes(date: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(dtf.formatToParts(date).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - date.getTime()) / 60000);
}

/**
 * Lokale Wandzeit ("2025-05-29", "19:00") in einer Zeitzone → UTC-Date.
 * Bei nicht existierenden Zeiten (Zeitumstellung im Frühjahr) wird nach vorne verschoben;
 * bei doppelten Zeiten (Herbst) wird die erste (Sommerzeit) gewählt.
 */
export function zonedToUtc(dateStr: string, timeStr: string, timeZone: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  if (![y, m, d, hh, mm].every(Number.isFinite)) throw new Error("Ungültiges Datum/Uhrzeit");
  const naive = Date.UTC(y, m - 1, d, hh, mm);
  const wanted = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  const oBefore = tzOffsetMinutes(new Date(naive - 12 * 3600000), timeZone);
  const oAfter = tzOffsetMinutes(new Date(naive + 12 * 3600000), timeZone);
  const candidates = [...new Set([naive - oBefore * 60000, naive - oAfter * 60000])].sort((a, b) => a - b);
  const valid = candidates.filter((c) => {
    const p = localParts(new Date(c), timeZone);
    return p.date === dateStr && p.time === wanted;
  });
  // mehrdeutig (Herbst) → frühere Instanz; nicht existent (Frühjahr) → um die Lücke nach vorne verschoben
  if (valid.length > 0) return new Date(valid[0]);
  return new Date(naive - oBefore * 60000);
}

export function localParts(date: Date, timeZone: string): { date: string; time: string; weekday: number } {
  const dtf = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
  });
  const p = Object.fromEntries(dtf.formatToParts(date).map((x) => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, weekday: wd };
}

/** Lokales Kalenderdatum + n Tage (rein kalendarisch, DST-sicher). */
export function addDaysLocal(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Lokales Datum + n Monate (Tag wird auf Monatsende begrenzt). */
export function addMonthsLocal(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + n, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Wochentag (0=So) eines lokalen Datums. */
export function weekdayOf(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Beginn (UTC) eines lokalen Kalendertags. */
export function startOfLocalDay(dateStr: string, timeZone: string): Date {
  return zonedToUtc(dateStr, "00:00", timeZone);
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(locale: string, timeZone: string, opts: Intl.DateTimeFormatOptions) {
  const k = locale + timeZone + JSON.stringify(opts);
  let f = fmtCache.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "de-DE", { timeZone, ...opts });
    fmtCache.set(k, f);
  }
  return f;
}

export function formatDate(d: Date | string, tz: string, locale = "de") {
  return fmt(locale, tz, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
}
export function formatDateLong(d: Date | string, tz: string, locale = "de") {
  return fmt(locale, tz, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
}
export function formatDayShort(d: Date | string, tz: string, locale = "de") {
  return fmt(locale, tz, { weekday: "short", day: "numeric", month: "short" }).format(new Date(d));
}
export function formatTime(d: Date | string, tz: string, locale = "de") {
  return fmt(locale, tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d));
}
export function formatDateTime(d: Date | string, tz: string, locale = "de") {
  return `${formatDate(d, tz, locale)}, ${formatTime(d, tz, locale)}${locale === "de" ? " Uhr" : ""}`;
}
export function formatDuration(minutes: number, locale = "de") {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} Min.`;
  const hs = m === 0 ? `${h}` : `${h},${Math.round((m / 60) * 10)}`;
  return locale === "en" ? `${hs.replace(",", ".")} h` : `ca. ${hs} Std.`;
}
