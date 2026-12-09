import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ownOccurrences } from "@/lib/dashboard";
import { getDefaultRegion } from "@/lib/queries";
import { addDaysLocal, formatDateLong, formatTime, localParts, startOfLocalDay } from "@/lib/time";
import { MonthCalendar } from "@/components/month-calendar";
import { CapacityBar, ExecBadge } from "@/components/dashboard-ui";

export const metadata = { title: "Kalender" };

export default async function Page({ searchParams }: { searchParams: Promise<{ monat?: string; tag?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser({ verified: true });
  const tz = (await getDefaultRegion()).timezone;
  const today = localParts(new Date(), tz).date;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.tag ?? "") ? sp.tag! : null;
  const month = /^\d{4}-\d{2}$/.test(sp.monat ?? "") ? sp.monat! : (day ?? today).slice(0, 7);
  const occs = await ownOccurrences(user.id, { from: startOfLocalDay(`${month}-01`, tz), to: startOfLocalDay(addDaysLocal(`${month}-01`, 42), tz), includeCancelled: true });
  const marks = new Map<string, { count: number; tone?: "ok" | "warn" | "off" }>();
  const byDay = new Map<string, typeof occs>();
  for (const o of occs) {
    const d = localParts(o.occ.startsAt, tz).date;
    byDay.set(d, [...(byDay.get(d) ?? []), o]);
    const tone = o.occ.status === "cancelled" ? "off" : o.avail.executionState === "open" ? "warn" : "ok";
    marks.set(d, { count: (marks.get(d)?.count ?? 0) + 1, tone });
  }
  const days = [...byDay.keys()].filter((d) => d.startsWith(month) && (!day || d === day)).sort();
  return (
    <div>
      <h1 className="text-3xl font-bold">Kalender</h1>
      <div className="mt-5 grid gap-5 lg:grid-cols-[360px_1fr]">
        <section className="card self-start p-5">
          <MonthCalendar month={month} today={today} marks={marks} hrefFor={(m) => `/dashboard/kalender?monat=${m}`} dayHref={(d) => `/dashboard/kalender?tag=${d}`} size="lg" />
          <ul className="mt-4 space-y-1 text-xs text-muted">
            <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-olive" /> Findet statt / Mindestzahl erreicht</li>
            <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-amber" /> Mindestzahl noch offen</li>
            <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-danger" /> Abgesagt</li>
          </ul>
        </section>
        <section className="space-y-4">
          {day && <Link href={`/dashboard/kalender?monat=${month}`} className="text-sm text-forest underline">Ganzen Monat anzeigen</Link>}
          {days.length === 0 && <p className="card p-5 text-muted">Keine Termine in diesem Zeitraum.</p>}
          {days.map((d) => (
            <div key={d}>
              <h2 className="mb-2 font-semibold">{formatDateLong(startOfLocalDay(d, tz), tz)}</h2>
              <ul className="space-y-2">
                {byDay.get(d)!.map((o) => (
                  <li key={o.occ.id}>
                    <Link href={`/dashboard/termine/${o.occ.id}`} className="card flex flex-wrap items-center gap-4 p-4 hover:shadow-[var(--shadow-float)]">
                      <span className="w-24 font-semibold">{formatTime(o.occ.startsAt, tz)}–{formatTime(o.occ.endsAt, tz)}</span>
                      <span className="min-w-40 flex-1 font-medium">{o.offer.title}</span>
                      <CapacityBar taken={o.avail.activeSeats} max={o.occ.maxParticipants} min={o.occ.minParticipants} />
                      <ExecBadge a={o.avail} status={o.occ.status} min={o.occ.minParticipants} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
