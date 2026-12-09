import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarCheck, CalendarDays, Info, MessageCircleQuestion, Mountain, Plus, Users } from "lucide-react";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { ownOccurrences, ownOffers, ownReservations, openQuestionCount } from "@/lib/dashboard";
import { getDefaultRegion } from "@/lib/queries";
import { addDaysLocal, formatDayShort, formatTime, localParts, startOfLocalDay } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { MonthCalendar } from "@/components/month-calendar";
import { OfferImage } from "@/components/media";
import { CapacityBar, ExecBadge, StatCard, StatusBadge, initials } from "@/components/dashboard-ui";
import { EmptyState } from "@/components/section";

export const metadata = { title: "Übersicht" };

export default async function Page({ searchParams }: { searchParams: Promise<{ monat?: string; filter?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser({ verified: true });
  const host = await getHostProfileForUser(user.id);
  const region = await getDefaultRegion();
  const tz = region.timezone;
  const now = new Date();
  const today = localParts(now, tz).date;
  const month = /^\d{4}-\d{2}$/.test(sp.monat ?? "") ? sp.monat! : today.slice(0, 7);
  const monthStart = startOfLocalDay(`${month}-01`, tz);
  const monthEnd = startOfLocalDay(addDaysLocal(`${month}-01`, 42), tz);

  const [offersList, upcoming, monthOccs, res14, questionsOpen] = await Promise.all([
    ownOffers(user.id),
    ownOccurrences(user.id, { from: now, limit: 50 }),
    ownOccurrences(user.id, { from: monthStart, to: monthEnd, includeCancelled: true }),
    ownReservations(user.id, { from: now, to: new Date(now.getTime() + 14 * 86400000) }),
    openQuestionCount(user.id),
  ]);
  const activeOffers = offersList.filter((o) => o.status === "published").length;
  const seats14 = res14.filter((r) => r.r.status === "active").reduce((s, r) => s + r.r.seats, 0);
  const openDecisions = upcoming.filter((o) => o.occ.status === "scheduled" && !o.occ.guaranteed && o.avail.missingForMin > 0).length;
  const marks = new Map<string, { count: number; tone?: "ok" | "warn" | "off" }>();
  for (const o of monthOccs) {
    const d = localParts(o.occ.startsAt, tz).date;
    const prev = marks.get(d);
    const tone = o.occ.status === "cancelled" ? "off" : o.avail.executionState === "open" ? "warn" : "ok";
    marks.set(d, { count: (prev?.count ?? 0) + 1, tone: prev?.tone === "warn" ? "warn" : tone });
  }
  const filter = sp.filter === "offen" ? "pending_verification" : sp.filter === "bestaetigt" ? "active" : null;
  const recent = (await ownReservations(user.id, { from: now, limit: 12 })).filter((r) => !filter || r.r.status === filter);
  const firstName = (host?.contactName ?? user.name).split(" ")[0];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[var(--radius-card)] bg-forest text-white">
        <Image src={host?.headerPath ?? "/demo/hero-wandergruppe.jpg"} alt="" fill sizes="900px" priority unoptimized={!!host?.headerPath?.startsWith("/media/")} className="object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-dark/90 via-forest-dark/60 to-transparent" />
        <div className="relative p-6 sm:p-9">
          <h1 className="text-3xl font-bold sm:text-[44px]">Willkommen zurück, {firstName}!</h1>
          <p className="mt-2 max-w-lg text-white/90">Verwalte deine Angebote, Termine und Reservierungen im {"Allgäu Offline Club"}.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {host && (
              <Link href="/dashboard/angebote/neu?typ=erlebnis" className="btn btn-light">
                <Plus className="size-4" /> Neues Erlebnis
              </Link>
            )}
            <Link href="/dashboard/angebote/neu?typ=treffen" className="btn border border-white/40 text-white hover:bg-white/10">
              <Plus className="size-4" /> Kostenloses Treffen
            </Link>
          </div>
        </div>
      </section>

      {host && host.status !== "approved" && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-bg p-4 text-sm text-amber">
          <Info className="mt-0.5 size-4 shrink-0" />
          {host.status === "submitted"
            ? "Dein Gastgeberprofil wird geprüft. Erlebnisse kannst du schon vorbereiten und einreichen – öffentlich sichtbar werden sie nach der Freigabe."
            : host.status === "changes_requested"
              ? `Bitte überarbeite dein Profil: ${host.reviewNote ?? ""}`
              : "Dein Gastgeberprofil ist noch nicht eingereicht."}{" "}
          <Link href="/gastgeber-werden" className="font-semibold underline">Zum Profil</Link>
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Kennzahlen">
        <StatCard icon={<Users className="size-4 text-forest" />} label="Reservierte Plätze" value={seats14} sub="in den nächsten 14 Tagen" />
        <StatCard icon={<CalendarDays className="size-4 text-forest" />} label="Kommende Termine" value={upcoming.length} sub={openDecisions ? `${openDecisions} noch ohne Mindestzahl` : "alle Mindestzahlen erreicht"} />
        <StatCard icon={<Mountain className="size-4 text-forest" />} label="Aktive Angebote" value={activeOffers} sub="veröffentlicht" />
        <StatCard icon={<MessageCircleQuestion className="size-4 text-forest" />} label="Offene Fragen" value={questionsOpen} sub="von Teilnehmenden" />
      </section>

      <div className="grid gap-6 2xl:grid-cols-2 [&>*]:min-w-0">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-2xl font-bold"><CalendarCheck className="size-6 text-forest" /> Dein Kalender</h2>
            <Link href="/dashboard/kalender" className="inline-flex items-center gap-1 text-sm font-semibold text-forest">Zum Kalender <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid gap-5 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
            <MonthCalendar month={month} today={today} marks={marks} hrefFor={(m) => `/dashboard?monat=${m}`} dayHref={(d) => `/dashboard/kalender?tag=${d}`} />
            <div>
              <p className="mb-2 font-semibold">Nächste Termine</p>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted">Noch keine Termine geplant.</p>
              ) : (
                <ul className="space-y-2">
                  {upcoming.slice(0, 4).map((o) => (
                    <li key={o.occ.id}>
                      <Link href={`/dashboard/termine/${o.occ.id}`} className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-cream">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-sage">
                          <OfferImage image={o.offer.images[0]} sizes="48px" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs text-muted">{formatDayShort(o.occ.startsAt, tz)} · {formatTime(o.occ.startsAt, tz)}</span>
                          <span className="block truncate text-sm font-semibold">{o.offer.title}</span>
                        </span>
                        <span className="rounded-full bg-sage px-2 py-0.5 text-xs font-semibold">{o.avail.activeSeats}/{o.occ.maxParticipants}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-2xl font-bold"><Mountain className="size-6 text-forest" /> Meine Angebote</h2>
            <Link href={host ? "/dashboard/angebote/neu?typ=erlebnis" : "/dashboard/angebote/neu?typ=treffen"} className="btn btn-primary btn-sm">
              <Plus className="size-4" /> {host ? "Neues Erlebnis erstellen" : "Neues Treffen"}
            </Link>
          </div>
          {offersList.length === 0 ? (
            <EmptyState title="Noch keine Angebote" sub="Lege dein erstes Angebot an – es bleibt ein Entwurf, bis du es einreichst." />
          ) : (
            <ul className="divide-y divide-line">
              {offersList.slice(0, 5).map((o) => {
                const next = upcoming.find((u) => u.offer.id === o.id);
                return (
                  <li key={o.id}>
                    <Link href={`/dashboard/angebote/${o.id}`} className="flex items-center gap-3 py-2.5 hover:bg-cream/60">
                      <span className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-sage">
                        <OfferImage image={o.images[0]} sizes="64px" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{o.title}</span>
                        <span className="block truncate text-xs text-muted">{o.type === "meetup" ? "Kostenloses Treffen" : formatMoney(o.priceCents, o.currency) + " p. P., zahlbar vor Ort"}</span>
                      </span>
                      <StatusBadge status={o.status} />
                      <span className="hidden w-16 text-right text-sm text-muted sm:block">{next ? `${next.avail.activeSeats}/${next.occ.maxParticipants}` : "–"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
          <h2 className="flex items-center gap-2 text-2xl font-bold"><Users className="size-6 text-forest" /> Aktuelle Reservierungen</h2>
          <div className="flex gap-1 rounded-xl bg-sand-light p-1 text-sm">
            {[
              ["Alle", undefined],
              ["Bestätigt", "bestaetigt"],
              ["E-Mail offen", "offen"],
            ].map(([l, v]) => (
              <Link key={l} href={v ? `/dashboard?filter=${v}` : "/dashboard"} scroll={false} className={`rounded-lg px-3 py-1.5 font-semibold ${sp.filter === v ? "bg-forest text-white" : "text-ink/70"}`}>
                {l}
              </Link>
            ))}
          </div>
          <Link href="/dashboard/reservierungen" className="inline-flex items-center gap-1 text-sm font-semibold text-forest">Alle Reservierungen <ArrowRight className="size-4" /></Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-5 pb-6 text-muted">Keine kommenden Reservierungen.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-cream text-left text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Reservierung</th>
                  <th className="px-3 py-2.5 font-semibold">Angebot</th>
                  <th className="px-3 py-2.5 font-semibold">Datum</th>
                  <th className="px-3 py-2.5 font-semibold">Personen</th>
                  <th className="px-3 py-2.5 font-semibold">Auslastung</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Vor Ort</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recent.map(({ r, occ, offer }) => {
                  const o = upcoming.find((u) => u.occ.id === occ.id);
                  return (
                    <tr key={r.id} className="hover:bg-cream/50">
                      <td className="px-5 py-3">
                        <Link href={`/dashboard/termine/${occ.id}`} className="flex items-center gap-2">
                          <span className="rounded-md bg-sand-light px-2 py-1 font-mono text-xs">{r.code}</span>
                          <span className="grid size-7 place-items-center rounded-full bg-sage text-[11px] font-semibold">{initials(r.name)}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 font-medium">{offer.title}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatDayShort(occ.startsAt, tz)}<br /><span className="text-muted">{formatTime(occ.startsAt, tz)}–{formatTime(occ.endsAt, tz)}</span></td>
                      <td className="px-3 py-3">{r.seats} {r.seats === 1 ? "Person" : "Personen"}</td>
                      <td className="px-3 py-3">{o ? <CapacityBar taken={o.avail.activeSeats} max={occ.maxParticipants} min={occ.minParticipants} /> : "–"}</td>
                      <td className="px-3 py-3">{r.totalCents ? formatMoney(r.totalCents, r.currency) : "kostenlos"}</td>
                      <td className="px-3 py-3">
                        {r.status === "active" ? (
                          <span className="rounded-full bg-good-bg px-2.5 py-0.5 text-xs font-semibold text-good">Bestätigt</span>
                        ) : (
                          <span className="rounded-full bg-amber-bg px-2.5 py-0.5 text-xs font-semibold text-amber" title="Plätze werden kurz gehalten, bis die E-Mail bestätigt ist">E-Mail offen</span>
                        )}
                        {o && <span className="mt-1 block"><ExecBadge a={o.avail} status={occ.status} min={occ.minParticipants} /></span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-line px-5 py-3 text-xs text-muted">
          Beträge sind Informationen für die Bezahlung vor Ort – die Plattform wickelt keine Zahlungen ab und zahlt nichts aus.
        </p>
      </section>
    </div>
  );
}
