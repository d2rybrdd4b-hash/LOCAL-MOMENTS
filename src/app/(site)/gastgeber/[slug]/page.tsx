import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { ArrowRight, BadgeCheck, CalendarCheck, Globe, Languages, MapPin, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { hostProfiles, occurrences, offers, places } from "@/db/schema";
import { getDict } from "@/lib/i18n";
import { onePerOffer, searchOccurrences } from "@/lib/queries";
import { formatDate } from "@/lib/time";
import { appUrl } from "@/config/brand";
import { OccurrenceTile } from "@/components/occurrence";
import { EmptyState } from "@/components/section";
import { Avatar, OfferImage } from "@/components/media";

async function load(slug: string) {
  const [row] = await db.select({ h: hostProfiles, place: places }).from(hostProfiles).leftJoin(places, eq(hostProfiles.placeId, places.id)).where(eq(hostProfiles.slug, slug));
  return row && row.h.status === "approved" ? row : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const row = await load((await params).slug);
  if (!row) return { title: "Gastgeber", robots: { index: false } };
  return {
    title: `${row.h.displayName} – ${row.h.tagline ?? "Gastgeber"}`,
    description: row.h.bio?.slice(0, 155),
    alternates: { canonical: `/gastgeber/${row.h.slug}` },
    robots: row.h.isDemo ? { index: false } : undefined,
    openGraph: { title: row.h.displayName, description: row.h.tagline ?? undefined, images: row.h.headerPath ? [row.h.headerPath] : undefined },
  };
}

const LANG: Record<string, string> = { de: "Deutsch", en: "Englisch", fr: "Französisch", it: "Italienisch" };

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ ansicht?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const row = await load(slug);
  if (!row) notFound();
  const { h, place } = row;
  const { t, locale } = await getDict();
  const now = new Date();
  const upcoming = onePerOffer(await searchOccurrences({}, { from: now, to: new Date(now.getTime() + 365 * 86400000), hostId: h.id, limit: 60 }));
  const past = await db
    .select({ occ: occurrences, offer: offers })
    .from(occurrences)
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .where(and(eq(offers.hostId, h.id), eq(occurrences.status, "completed"), lt(occurrences.endsAt, now)))
    .orderBy(desc(occurrences.startsAt))
    .limit(12);
  const [{ done }] = await db
    .select({ done: sql<number>`count(*)::int` })
    .from(occurrences)
    .innerJoin(offers, eq(occurrences.offerId, offers.id))
    .where(and(eq(offers.hostId, h.id), eq(occurrences.status, "completed")));
  const showPast = sp.ansicht === "vergangen";
  const first = h.displayName.split(/[\s(–-]/)[0];

  return (
    <div>
      <section className="relative overflow-hidden bg-forest-dark text-white">
        {h.headerPath && <Image src={h.headerPath} alt="" fill priority sizes="100vw" unoptimized={h.headerPath.startsWith("/media/")} className="object-cover opacity-55" />}
        <div className="absolute inset-0 bg-gradient-to-r from-forest-dark/90 via-forest-dark/55 to-forest-dark/10" />
        <div className="container-page relative py-14 sm:py-20">
          <p className="text-xs font-semibold tracking-[0.25em] text-white/80 uppercase">Gastgeber-Profil</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <span className="rounded-full ring-4 ring-white/30"><Avatar name={h.displayName} src={h.avatarPath} size={84} /></span>
            <div>
              <h1 className="flex flex-wrap items-center gap-3 text-4xl font-bold sm:text-5xl">
                {h.displayName}
                <span className="inline-flex items-center gap-1 rounded-full border border-white/50 px-3 py-1 text-sm font-semibold"><BadgeCheck className="size-4" /> Geprüfte:r Gastgeber:in</span>
              </h1>
              <p className="mt-1 font-display text-xl text-white/90 sm:text-2xl">{h.tagline}</p>
            </div>
          </div>
          <p className="mt-4 flex flex-wrap gap-4 text-white/85">
            {place && <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" /> {place.name}, Allgäu</span>}
            <span className="inline-flex items-center gap-1.5"><Languages className="size-4" /> {h.languages.map((l) => LANG[l] ?? l).join(", ")}</span>
          </p>
          <a href="#erlebnisse" className="btn btn-light mt-6">Erlebnisse mit {first} entdecken <ArrowRight className="size-4" /></a>
          {h.isDemo && <p className="mt-4 inline-block rounded bg-white/15 px-2 py-1 text-xs">Demo-Profil – frei erfunden, Bilder sind Beispielbilder.</p>}
        </div>
      </section>

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[1.3fr_1fr_0.9fr]">
        <section>
          <h2 className="text-3xl font-bold">Über {first}</h2>
          <p className="mt-3 whitespace-pre-line text-ink/85">{h.bio}</p>
        </section>
        <section>
          <h2 className="text-3xl font-bold">Qualifikationen & Erfahrung</h2>
          {h.specialty ? <p className="mt-3 whitespace-pre-line text-ink/85">{h.specialty}</p> : <p className="mt-3 text-muted">Keine Angaben.</p>}
          <p className="mt-3 text-xs text-muted">Selbstangaben des Gastgebers. Was wir geprüft haben, steht im Kasten daneben.</p>
        </section>
        <aside className="self-start rounded-[var(--radius-card)] bg-sand-light/70 p-5">
          <ul className="space-y-4 text-sm">
            <li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-forest" /><span><strong className="block">Geprüft</strong>{h.verifiedScope ?? "Identität und Tätigkeit"}</span></li>
            {place && <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-forest" /><span><strong className="block">Region</strong>{place.name}</span></li>}
            {h.approvedAt && <li className="flex gap-3"><CalendarCheck className="size-5 shrink-0 text-forest" /><span><strong className="block">Dabei seit</strong>{new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric" }).format(h.approvedAt)}</span></li>}
            <li className="flex gap-3"><BadgeCheck className="size-5 shrink-0 text-forest" /><span><strong className="block">Durchgeführte Termine</strong>{Number(done)} auf dieser Plattform</span></li>
            {h.website && <li className="flex gap-3"><Globe className="size-5 shrink-0 text-forest" /><a href={h.website} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline">{h.website.replace(/^https?:\/\//, "")}</a></li>}
          </ul>
          <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Bewertungen gibt es in Phase 1 bewusst noch nicht – wir zeigen keine ungeprüften Sterne.</p>
        </aside>
      </div>

      <section id="erlebnisse" className="container-page pb-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-bold">{first}s Erlebnisse im Allgäu</h2>
          <div className="flex gap-2">
            <Link href={`/gastgeber/${h.slug}#erlebnisse`} className="chip" data-active={!showPast || undefined}>Bevorstehend ({upcoming.length})</Link>
            <Link href={`/gastgeber/${h.slug}?ansicht=vergangen#erlebnisse`} className="chip" data-active={showPast || undefined}>Vergangen ({past.length})</Link>
          </div>
        </div>
        {!showPast ? (
          upcoming.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{upcoming.map((o) => <OccurrenceTile key={o.id} o={o} t={t} locale={locale} />)}</div>
          ) : (
            <EmptyState title="Gerade keine Termine geplant" sub="Schau bald wieder vorbei." />
          )
        ) : past.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {past.map(({ occ, offer }) => (
              <li key={occ.id} className="card flex items-center gap-3 p-3">
                <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-sage"><OfferImage image={offer.images[0]} sizes="80px" /></span>
                <span><span className="block font-semibold">{offer.title}</span><span className="text-sm text-muted">{formatDate(occ.startsAt, "Europe/Berlin", locale)}</span></span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Noch keine vergangenen Termine" />
        )}
        <div className="mt-10 flex items-center gap-4 rounded-[var(--radius-card)] border border-line bg-paper p-4 sm:w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/qr?p=${encodeURIComponent(`/gastgeber/${h.slug}`)}`} alt="QR-Code zu diesem Profil" className="size-24" />
          <p className="text-sm text-muted">Profil teilen:<br /><span className="font-mono text-ink">{appUrl(`/gastgeber/${h.slug}`).replace(/^https?:\/\//, "")}</span></p>
        </div>
      </section>
    </div>
  );
}
