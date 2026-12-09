import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDaysLocal, addMonthsLocal, weekdayOf } from "@/lib/time";

const WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** Monatsübersicht mit Markierungen. month = "YYYY-MM". */
export function MonthCalendar({
  month,
  today,
  marks,
  hrefFor,
  dayHref,
  size = "sm",
}: {
  month: string;
  today: string;
  marks: Map<string, { count: number; tone?: "ok" | "warn" | "off" }>;
  hrefFor: (month: string) => string;
  dayHref?: (date: string) => string;
  size?: "sm" | "lg";
}) {
  const first = `${month}-01`;
  const offset = (weekdayOf(first) + 6) % 7; // Montag = 0
  const start = addDaysLocal(first, -offset);
  const days = Array.from({ length: 42 }, (_, i) => addDaysLocal(start, i));
  const weeks = days.slice(35).some((d) => d.startsWith(month)) ? 6 : 5;
  const label = new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(first + "T12:00:00Z"));
  const prev = addMonthsLocal(first, -1).slice(0, 7);
  const next = addMonthsLocal(first, 1).slice(0, 7);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Link href={hrefFor(prev)} className="grid size-9 place-items-center rounded-lg hover:bg-sage" aria-label="Vorheriger Monat" scroll={false}>
          <ChevronLeft className="size-5" />
        </Link>
        <p className="font-semibold capitalize">{label}</p>
        <Link href={hrefFor(next)} className="grid size-9 place-items-center rounded-lg hover:bg-sage" aria-label="Nächster Monat" scroll={false}>
          <ChevronRight className="size-5" />
        </Link>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-muted">
        {WD.map((d) => (
          <span key={d} className="py-1">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 text-center">
        {days.slice(0, weeks * 7).map((d) => {
          const inMonth = d.startsWith(month);
          const m = marks.get(d);
          const isToday = d === today;
          const cls = `relative mx-auto grid place-items-center rounded-full ${size === "lg" ? "size-11 text-base" : "size-9 text-sm"} ${
            isToday ? "bg-forest font-semibold text-white" : inMonth ? "text-ink" : "text-muted/50"
          } ${m && !isToday ? "font-semibold" : ""}`;
          const dot = m && (
            <span
              className={`absolute bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full ${isToday ? "bg-white" : m.tone === "warn" ? "bg-amber" : m.tone === "off" ? "bg-danger" : "bg-olive"}`}
              aria-hidden
            />
          );
          const content = (
            <>
              {Number(d.slice(8))}
              {dot}
              {m && <span className="sr-only">, {m.count} Termin(e)</span>}
            </>
          );
          return (
            <div key={d} className="py-0.5">
              {m && dayHref ? (
                <Link href={dayHref(d)} className={`${cls} hover:ring-2 hover:ring-sage-dark`}>
                  {content}
                </Link>
              ) : (
                <span className={cls}>{content}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
