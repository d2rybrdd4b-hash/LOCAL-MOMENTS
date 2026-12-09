import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { ChevronLeft, ChevronRight, List, Map as MapIcon, CalendarDays, SlidersHorizontal, X } from "lucide-react";
import { db } from "@/db";
import { places as placesT } from "@/db/schema";
import { getDict } from "@/lib/i18n";
import { getCategories, getDefaultRegion, getPlaces, searchOccurrences, type OccurrenceCard } from "@/lib/queries";
import { activeFilterCount, filtersToQuery, parseFilters, withFilters, RADII, type Filters } from "@/lib/search-params";
import { addDaysLocal, formatDayShort, formatTime, localParts, startOfLocalDay, weekdayOf } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { OccurrenceRow, OccurrenceSlot } from "./occurrence";
import { RegionMap } from "./region-map";
import { SearchBar } from "./search-bar";
import { EmptyState } from "./section";
import { searchLabels } from "@/lib/ui-labels";

type SP = Record<string, string | string[] | undefined>;

/** Freitext "Ort oder PLZ" → Ort-Slug (sonst Volltextsuche). */
async function resolveWo(wo: string) {
  const v = wo.trim().toLowerCase();
  if (!v) return null;
  const [p] = await db
    .select({ slug: placesT.slug })
    .from(placesT)
    .where(sql`lower(${placesT.name}) = ${v} or ${v} = any(${placesT.postalCodes}) or lower(${placesT.name}) like ${v + "%"}`)
    .limit(1);
  return p?.slug ?? null;
}

export async function Explore({ searchParams, base, fixed = {}, title, intro }: { searchParams: SP; base: string; fixed?: Filters; title: string; intro: string }) {
  const wo = typeof searchParams.wo === "string" ? searchParams.wo : undefined;
  if (wo !== undefined) {
    const rest = parseFilters(searchParams);
    const slug = await resolveWo(wo);
    redirect(base + filtersToQuery(slug ? { ...rest, ort: slug, lat: undefined, lng: undefined } : { ...rest, q: wo.trim() || undefined }));
  }
  const { t, locale } = await getDict();
  const f = { ...parseFilters(searchParams), ...fixed };
  const urlF = parseFilters(searchParams); // ohne fixe Filter (für Links)
  const view = f.view ?? "liste";
  const region = (await getDefaultRegion())!;
  const [cats, places] = await Promise.all([getCategories(), getPlaces()]);
  const tz = region.timezone;

  // Kalender: Woche ab Montag
  const today = localParts(new Date(), tz).date;
  const weekStart = (() => {
    const d = f.woche ?? (f.datum && /^\d/.test(f.datum) ? f.datum : today);
    const wd = weekdayOf(d);
    return addDaysLocal(d, wd === 0 ? -6 : 1 - wd);
  })();
  const results =
    view === "kalender"
      ? await searchOccurrences({ ...f, datum: undefined }, { from: startOfLocalDay(weekStart, tz), to: startOfLocalDay(addDaysLocal(weekStart, 7), tz), includeCancelled: true })
      : await searchOccurrences(f, { includeCancelled: false });

  const place = f.ort ? places.find((p) => p.slug === f.ort) : undefined;
  const center = place ? { lat: place.lat, lng: place.lng, label: place.name } : f.lat !== undefined && f.lng !== undefined ? { lat: f.lat, lng: f.lng, label: t.search.myLocation } : null;
  const href = (patch: Partial<Record<keyof Filters, unknown>>) => withFilters(base, urlF, patch);
  const q = t.search.quick;
  const toggles: [string, boolean, Partial<Record<keyof Filters, unknown>>][] = [
    [q.today, f.datum === "heute", { datum: f.datum === "heute" ? undefined : "heute" }],
    [q.tomorrow, f.datum === "morgen", { datum: f.datum === "morgen" ? undefined : "morgen" }],
    [q.weekend, f.datum === "wochenende", { datum: f.datum === "wochenende" ? undefined : "wochenende" }],
    [q.week, f.datum === "woche", { datum: f.datum === "woche" ? undefined : "woche" }],
    ...(fixed.typ ? [] : ([[q.free, f.preis === "kostenlos", { preis: f.preis === "kostenlos" ? undefined : "kostenlos" }]] as [string, boolean, Partial<Record<keyof Filters, unknown>>][])),
    [q.family, !!f.familie, { familie: f.familie ? undefined : true }],
    [q.rain, !!f.regen, { regen: f.regen ? undefined : true }],
    [q.outdoor, f.art === "outdoor", { art: f.art === "outdoor" ? undefined : "outdoor" }],
    [q.indoor, f.art === "indoor", { art: f.art === "indoor" ? undefined : "indoor" }],
  ];
  const nActive = activeFilterCount(urlF);
  const catName = (c: { nameDe: string; nameEn: string }) => (locale === "en" ? c.nameEn : c.nameDe);

  return (
    <div>
      <section className="relative overflow-hidden bg-forest-dark text-white">
        <div className="absolute inset-0 bg-[url('/demo/hero-wandergruppe.jpg')] bg-cover bg-[center_35%] opacity-35" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-dark via-forest-dark/80 to-forest-dark/30" aria-hidden />
        <div className="container-page relative pt-10 pb-24 sm:pt-14">
          <h1 className="text-4xl font-bold sm:text-5xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-white/85 sm:text-lg">{intro}</p>
        </div>
      </section>
      <div className="container-page relative -mt-16">
        <SearchBar
          variant="compact"
          action={base}
          labels={searchLabels(t)}
          categories={cats.map((c) => ({ slug: c.slug, name: catName(c) }))}
          places={places.map((p) => ({ name: p.name, plz: p.postalCodes }))}
          initial={{ wo: place?.name, radius: f.radius, datum: f.datum, kat: f.kat, personen: f.personen, preis: f.preis, lat: f.lat, lng: f.lng }}
          hidden={{ view: f.view, familie: f.familie ? "1" : undefined, regen: f.regen ? "1" : undefined, art: f.art }}
        />
      </div>

      <div className="container-page mt-6">
        {/* Ansichten + Schnellfilter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-line bg-paper p-1" role="tablist" aria-label="Ansicht">
            {(
              [
                ["liste", t.search.views.list, List],
                ["karte", t.search.views.map, MapIcon],
                ["kalender", t.search.views.calendar, CalendarDays],
              ] as const
            ).map(([v, label, Icon]) => (
              <Link
                key={v}
                role="tab"
                aria-selected={view === v}
                href={href({ view: v === "liste" ? undefined : v, woche: undefined })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold ${view === v ? "bg-forest text-white" : "text-ink/80 hover:bg-sage/60"}`}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            ))}
          </div>
          <ul className="-mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
            {toggles.map(([label, on, patch]) => (
              <li key={label} className="shrink-0">
                <Link href={href(patch)} className="chip" data-active={on} aria-pressed={on}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Kategorien */}
        <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <li className="shrink-0">
            <Link href={href({ kat: undefined })} className="chip" data-active={!f.kat}>
              {t.search.allCategories}
            </Link>
          </li>
          {cats.map((c) => (
            <li key={c.slug} className="shrink-0">
              <Link href={href({ kat: f.kat === c.slug ? undefined : c.slug })} className="chip" data-active={f.kat === c.slug}>
                {catName(c)}
              </Link>
            </li>
          ))}
        </ul>

        {/* Weitere Filter (funktioniert ohne JavaScript) */}
        <details className="mt-3 rounded-2xl border border-line bg-paper" open={false}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold">
            <SlidersHorizontal className="size-4 text-olive" /> {t.search.moreFilters}
            {nActive > 0 && <span className="rounded-full bg-forest px-2 text-xs text-white">{nActive}</span>}
          </summary>
          <form action={base} method="get" className="grid gap-4 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries({ q: f.q, ort: f.ort, lat: f.lat, lng: f.lng, datum: f.datum, kat: f.kat, personen: f.personen, view: f.view }).map(([k, v]) =>
              v !== undefined ? <input key={k} type="hidden" name={k} value={String(v)} /> : null,
            )}
            <div>
              <label className="label" htmlFor="f-radius">{t.search.radius}</label>
              <select id="f-radius" name="radius" defaultValue={String(f.radius ?? 25)} className="field">
                {RADII.map((r) => (
                  <option key={r} value={r}>{r} km</option>
                ))}
              </select>
            </div>
            {!fixed.typ && (
              <div>
                <label className="label" htmlFor="f-preis">{t.search.price}</label>
                <select id="f-preis" name="preis" defaultValue={f.preis ?? ""} className="field">
                  <option value="">{t.search.priceAll}</option>
                  <option value="kostenlos">{t.search.priceFree}</option>
                  <option value="kostenpflichtig">{t.search.pricePaid}</option>
                </select>
              </div>
            )}
            {!fixed.typ && (
              <div>
                <label className="label" htmlFor="f-maxpreis">{t.search.maxPrice}</label>
                <input id="f-maxpreis" name="maxpreis" type="number" min={0} step={5} defaultValue={f.maxpreis ?? ""} className="field" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="f-sprache">{t.search.language}</label>
              <select id="f-sprache" name="sprache" defaultValue={f.sprache ?? ""} className="field">
                <option value="">–</option>
                <option value="de">Deutsch</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="f-art">Indoor / Outdoor</label>
              <select id="f-art" name="art" defaultValue={f.art ?? ""} className="field">
                <option value="">–</option>
                <option value="indoor">{q.indoor}</option>
                <option value="outdoor">{q.outdoor}</option>
              </select>
            </div>
            <fieldset className="space-y-2 sm:col-span-2 lg:col-span-3">
              <legend className="label">Optionen</legend>
              {(
                [
                  ["frei", t.search.onlyFree, f.frei],
                  ["bestaetigt", t.search.onlyConfirmed, f.bestaetigt],
                  ["familie", q.family, f.familie],
                  ["regen", q.rain, f.regen],
                ] as const
              ).map(([name, label, on]) => (
                <label key={name} className="mr-5 inline-flex items-center gap-2 text-[15px]">
                  <input type="checkbox" name={name} value="1" defaultChecked={!!on} className="size-5 accent-forest" /> {label}
                </label>
              ))}
            </fieldset>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
              <button className="btn-primary">{t.search.submit}</button>
              <Link href={base + (f.view ? `?view=${f.view}` : "")} className="btn-ghost">
                <X className="size-4" /> {t.search.reset}
              </Link>
            </div>
          </form>
        </details>

        <p className="mt-5 text-sm font-medium text-muted" aria-live="polite">
          {t.search.results(results.filter((r) => r.avail.bookingState !== "cancelled").length)}
          {center && ` · ${center.label}, ${f.radius ?? 25} km`}
        </p>

        <div className="mt-3">
          {view === "liste" && <ListView results={results} t={t} locale={locale} />}
          {view === "karte" && (
            <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
              <RegionMap
                bounds={{ south: region.boundsSouth, west: region.boundsWest, north: region.boundsNorth, east: region.boundsEast }}
                places={places.map((p) => ({ name: p.name, lat: p.lat, lng: p.lng, slug: p.slug }))}
                center={center}
                radiusKm={center ? (f.radius ?? 25) : undefined}
                height={720}
                markers={results.map((o) => ({
                  id: o.id,
                  lat: o.offer.lat,
                  lng: o.offer.lng,
                  title: o.offer.title,
                  href: `/erlebnis/${o.offer.slug}?termin=${o.id}`,
                  sub: `${formatDayShort(o.startsAt, tz, locale)}, ${formatTime(o.startsAt, tz, locale)} · ${o.priceCents ? formatMoney(o.priceCents, o.currency, locale) : t.occ.free} · ${o.place.name}`,
                  free: o.priceCents === 0,
                }))}
              />
              <div className="max-h-[720px] space-y-3 overflow-y-auto pr-1">
                {results.length === 0 ? <EmptyState title={t.search.noResults} sub={t.search.noResultsSub} /> : results.slice(0, 40).map((o) => <OccurrenceSlot key={o.id} o={o} t={t} locale={locale} />)}
              </div>
            </div>
          )}
          {view === "kalender" && (
            <WeekView results={results} weekStart={weekStart} today={today} tz={tz} t={t} locale={locale} prev={href({ woche: addDaysLocal(weekStart, -7), datum: undefined })} next={href({ woche: addDaysLocal(weekStart, 7), datum: undefined })} />
          )}
        </div>
      </div>
    </div>
  );
}

function ListView({ results, t, locale }: { results: OccurrenceCard[]; t: Awaited<ReturnType<typeof getDict>>["t"]; locale: string }) {
  if (results.length === 0) return <EmptyState title={t.search.noResults} sub={t.search.noResultsSub} action={<Link href="/treffen/neu" className="btn-secondary">Selbst ein Treffen starten</Link>} />;
  return (
    <div className="space-y-4">
      {results.map((o) => (
        <OccurrenceRow key={o.id} o={o} t={t} locale={locale} />
      ))}
    </div>
  );
}

function WeekView({
  results,
  weekStart,
  today,
  tz,
  t,
  locale,
  prev,
  next,
}: {
  results: OccurrenceCard[];
  weekStart: string;
  today: string;
  tz: string;
  t: Awaited<ReturnType<typeof getDict>>["t"];
  locale: string;
  prev: string;
  next: string;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDaysLocal(weekStart, i));
  const byDay = new Map<string, OccurrenceCard[]>();
  for (const o of results) {
    const d = localParts(o.startsAt, tz).date;
    byDay.set(d, [...(byDay.get(d) ?? []), o]);
  }
  const dayLabel = (d: string) => formatDayShort(startOfLocalDay(d, tz), tz, locale);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link href={prev} className="btn-secondary btn-sm" aria-label="Vorherige Woche">
          <ChevronLeft className="size-4" />
        </Link>
        <h2 className="font-sans text-lg font-semibold">
          {dayLabel(days[0])} – {dayLabel(days[6])}
        </h2>
        <Link href={next} className="btn-secondary btn-sm" aria-label="Nächste Woche">
          <ChevronRight className="size-4" />
        </Link>
      </div>
      <div className="grid gap-3 lg:grid-cols-7">
        {days.map((d) => {
          const list = byDay.get(d) ?? [];
          const past = d < today;
          return (
            <section key={d} aria-label={dayLabel(d)} className={`rounded-2xl p-2 ${d === today ? "bg-sage/80" : "bg-sand-light/60"} ${past ? "opacity-60" : ""}`}>
              <h3 className={`mb-2 px-1 font-sans text-sm font-bold ${d === today ? "text-forest" : ""}`}>
                {dayLabel(d)}
                {d === today && <span className="ml-1 font-medium">· {t.search.quick.today}</span>}
              </h3>
              <div className="space-y-2">
                {list.length === 0 ? <p className="px-1 py-3 text-[13px] text-muted">–</p> : list.map((o) => <OccurrenceSlot key={o.id} o={o} t={t} locale={locale} />)}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
