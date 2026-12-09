import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ShieldCheck, Users, Wallet, Search as SearchIcon, CalendarCheck, Sun, QrCode, MapPin } from "lucide-react";
import { getDict } from "@/lib/i18n";
import { getCategories, getFeaturedHosts, getPlaces, onePerOffer, searchOccurrences } from "@/lib/queries";
import { SearchBar } from "@/components/search-bar";
import { OccurrenceTile, OccurrenceSlot } from "@/components/occurrence";
import { SectionHead, EmptyState } from "@/components/section";
import { Avatar } from "@/components/media";
import { CategoryIcon } from "@/components/icons";
import { NewsletterForm } from "@/components/newsletter-form";
import { searchLabels } from "@/lib/ui-labels";
import { brand } from "@/config/brand";
import { getSetting } from "@/lib/queries";

export default async function HomePage() {
  const { t, locale } = await getDict();
  const [cats, places, today, weekend, upcomingPaid, upcomingFree, upcomingAll, hosts, seasonal] = await Promise.all([
    getCategories(),
    getPlaces(),
    searchOccurrences({ datum: "heute" }, { limit: 8 }),
    searchOccurrences({ datum: "wochenende" }, { limit: 12 }),
    searchOccurrences({ typ: "erlebnis" }, { limit: 30 }),
    searchOccurrences({ typ: "treffen" }, { limit: 12 }),
    searchOccurrences({}, { limit: 60 }),
    getFeaturedHosts(),
    getSetting<{ title: string; text: string; href: string } | null>("seasonal_theme", null),
  ]);
  const special = onePerOffer(upcomingPaid).slice(0, 6);
  const free = onePerOffer(upcomingFree).slice(0, 3);
  const newest = onePerOffer([...upcomingAll].sort((a, b) => +b.offer.createdAt - +a.offer.createdAt)).slice(0, 3);
  const weekendList = onePerOffer(weekend).slice(0, 4);
  const catName = (c: { nameDe: string; nameEn: string }) => (locale === "en" ? c.nameEn : c.nameDe);
  const q = t.search.quick;
  const quick: [string, string, React.ReactNode][] = [
    ["/erlebnisse?datum=heute", q.today, <Sun key="i" className="size-4" />],
    ["/erlebnisse?datum=morgen", q.tomorrow, <CalendarDays key="i" className="size-4" />],
    ["/erlebnisse?datum=wochenende", q.weekend, <CalendarCheck key="i" className="size-4" />],
    ["/erlebnisse?datum=woche", q.week, <CalendarDays key="i" className="size-4" />],
    ["/erlebnisse?preis=kostenlos", q.free, <Wallet key="i" className="size-4" />],
    ["/erlebnisse?familie=1", q.family, <CategoryIcon key="i" name="baby" />],
    ["/erlebnisse?regen=1", q.rain, <CategoryIcon key="i" name="book" />],
    ["/erlebnisse?art=outdoor", q.outdoor, <CategoryIcon key="i" name="mountain" />],
    ["/erlebnisse?art=indoor", q.indoor, <CategoryIcon key="i" name="hammer" />],
  ];
  const claim = brand.claim[locale];
  const cut = claim.lastIndexOf(" ") + 1; // letztes Wort hervorheben
  const [head1, head2] = [claim.slice(0, cut), claim.slice(cut)];

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-forest-dark text-white">
        <div className="absolute inset-0 -z-10">
          <Image src="/demo/hero-wandergruppe.jpg" alt="" fill priority sizes="100vw" className="object-cover object-[70%_30%] lg:object-[85%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-dark/90 via-forest-dark/55 to-transparent lg:via-forest-dark/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/70 via-transparent to-transparent" />
        </div>
        <div className="container-page pt-14 pb-40 sm:pt-20 lg:pt-24 lg:pb-44">
          <h1 className="max-w-2xl text-[44px] leading-[1.02] font-bold sm:text-6xl lg:text-[76px]">
            {head1}
            <span className="swoosh">{head2}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90 sm:text-xl">{t.home.heroSub}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/erlebnisse" className="btn bg-paper px-6 text-forest hover:bg-white">
              {t.home.ctaExplore} <ArrowRight className="size-5" />
            </Link>
            <Link href="/gastgeber-werden" className="btn-light px-6">
              {t.home.ctaHost}
            </Link>
          </div>
          <p className="mt-6 text-xs text-white/60">Beispielbild aus dem Designentwurf</p>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-28 lg:-mt-14">
        <SearchBar
          labels={searchLabels(t)}
          categories={cats.map((c) => ({ slug: c.slug, name: catName(c) }))}
          places={places.map((p) => ({ name: p.name, plz: p.postalCodes }))}
        />
      </div>

      {/* ── Vertrauen ────────────────────────────────────────────────────── */}
      <section className="container-page mt-8">
        <ul className="grid gap-4 sm:grid-cols-3 sm:divide-x sm:divide-line">
          {[
            [<ShieldCheck key="a" className="size-7" />, t.home.trust1, t.home.trust1Sub],
            [<Wallet key="b" className="size-7" />, t.home.trust2, t.home.trust2Sub],
            [<Users key="c" className="size-7" />, t.home.trust3, t.home.trust3Sub],
          ].map(([icon, a, b], i) => (
            <li key={i} className="flex items-center justify-center gap-3 px-4">
              <span className="text-olive">{icon}</span>
              <span className="leading-tight">
                <span className="block font-semibold">{a}</span>
                <span className="text-sm text-muted">{b}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Schnellfilter ────────────────────────────────────────────────── */}
      <nav aria-label="Schnellfilter" className="container-page mt-8">
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
          {quick.map(([href, label, icon]) => (
            <li key={href} className="shrink-0">
              <Link href={href} className="chip">
                <span className="text-olive">{icon}</span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* ── Heute ────────────────────────────────────────────────────────── */}
      <section className="container-page mt-12">
        <div className="rounded-[24px] bg-sage/70 p-5 sm:p-8">
          <SectionHead
            title={t.home.today}
            sub={t.home.todaySub}
            href="/erlebnisse?datum=heute"
            linkLabel={t.home.seeAll}
            icon={<CalendarDays className="mt-1.5 size-8 text-forest" />}
          />
          {today.length ? (
            <div className="-mx-1 grid auto-cols-[minmax(240px,1fr)] grid-flow-col gap-3 overflow-x-auto px-1 pb-1 lg:grid-flow-row lg:grid-cols-4">
              {today.slice(0, 4).map((o) => (
                <OccurrenceSlot key={o.id} o={o} t={t} locale={locale} />
              ))}
            </div>
          ) : (
            <EmptyState title={t.home.empty} sub={t.home.emptySub} action={<Link href="/erlebnisse?datum=morgen" className="btn-secondary">{q.tomorrow} →</Link>} />
          )}
        </div>
      </section>

      {/* ── Besondere Erlebnisse ─────────────────────────────────────────── */}
      <section className="container-page mt-16">
        <SectionHead title={t.home.special} sub={t.home.specialSub} href="/erlebnisse?typ=erlebnis" linkLabel={t.home.seeAll} />
        {special.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {special.map((o) => (
              <OccurrenceTile key={o.id} o={o} t={t} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState title={t.home.empty} sub={t.home.emptySub} />
        )}
      </section>

      {seasonal && (
        <section className="container-page mt-16">
          <Link href={seasonal.href} className="card flex flex-col gap-2 bg-sand-light p-6 hover:shadow-[var(--shadow-float)] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-2xl font-bold">{seasonal.title}</p>
              <p className="text-muted">{seasonal.text}</p>
            </div>
            <ArrowRight className="size-6 text-forest" />
          </Link>
        </section>
      )}

      {/* ── Wochenende ───────────────────────────────────────────────────── */}
      <section className="container-page mt-16">
        <SectionHead title={t.home.weekend} href="/erlebnisse?datum=wochenende" linkLabel={t.home.seeAll} />
        {weekendList.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {weekendList.map((o) => (
              <OccurrenceSlot key={o.id} o={o} t={t} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState title={t.home.empty} sub={t.home.emptySub} />
        )}
      </section>

      {/* ── Kostenlose Treffen ───────────────────────────────────────────── */}
      <section className="container-page mt-16">
        <SectionHead title={t.home.meetups} sub={t.home.meetupsSub} href="/treffen" linkLabel={t.home.seeAll} />
        {free.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {free.map((o) => (
              <OccurrenceTile key={o.id} o={o} t={t} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState title={t.home.empty} sub={t.home.emptySub} action={<Link href="/treffen/neu" className="btn-primary">Treffen erstellen</Link>} />
        )}
      </section>

      {/* ── So funktioniert's ────────────────────────────────────────────── */}
      <section className="container-page mt-20">
        <h2 className="text-center text-[34px] font-bold">{t.home.how}</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            [<SearchIcon key="1" className="size-6" />, t.home.how1, t.home.how1Sub],
            [<CalendarCheck key="2" className="size-6" />, t.home.how2, t.home.how2Sub],
            [<Sun key="3" className="size-6" />, t.home.how3, t.home.how3Sub],
          ].map(([icon, a, b], i) => (
            <li key={i} className="card p-6">
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-forest text-white">{icon}</span>
                <span className="font-display text-4xl font-bold text-sage-dark">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-xl font-bold">{a}</h3>
              <p className="mt-1.5 text-muted">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Neu ──────────────────────────────────────────────────────────── */}
      {newest.length > 0 && (
        <section className="container-page mt-16">
          <SectionHead title={t.home.newest} href="/erlebnisse" linkLabel={t.home.seeAll} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {newest.map((o) => (
              <OccurrenceTile key={o.id} o={o} t={t} locale={locale} />
            ))}
          </div>
        </section>
      )}

      {/* ── Gastgeber ────────────────────────────────────────────────────── */}
      {hosts.length > 0 && (
        <section className="container-page mt-16">
          <SectionHead title={t.home.hosts} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {hosts.map(({ host, place }) => (
              <Link key={host.id} href={`/gastgeber/${host.slug}`} className="card group flex flex-col overflow-hidden hover:shadow-[var(--shadow-float)]">
                <div className="relative h-28 bg-sage">
                  {host.headerPath && <Image src={host.headerPath} alt="" fill sizes="300px" className="object-cover" />}
                  {host.isDemo && <span className="absolute top-2 right-2 rounded bg-ink/70 px-1.5 py-0.5 text-[11px] font-semibold text-white uppercase">Demo</span>}
                </div>
                <div className="relative z-10 -mt-7 flex flex-1 flex-col px-4 pb-4">
                  <Avatar name={host.displayName} src={host.avatarPath} size={56} />
                  <p className="mt-2 font-display text-lg leading-tight font-bold group-hover:text-forest">{host.displayName}</p>
                  <p className="text-sm text-muted">{host.tagline}</p>
                  {place && (
                    <p className="mt-auto flex items-center gap-1 pt-2 text-sm text-muted">
                      <MapPin className="size-3.5" />
                      {place.name}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Gastgeber werden & Partner ───────────────────────────────────── */}
      <section className="container-page mt-20 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="card relative grid overflow-hidden bg-forest text-white sm:grid-cols-[1.1fr_1fr]">
          <div className="p-7 sm:p-9">
            <p className="text-xs font-semibold tracking-[0.2em] text-sage uppercase">Für lokale Expertinnen & Experten</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">{t.home.hostTeaser}</h2>
            <p className="mt-3 text-white/85">{t.home.hostTeaserSub}</p>
            <Link href="/gastgeber-werden" className="btn mt-6 bg-paper text-forest hover:bg-white">
              {t.nav.becomeHost} <ArrowRight className="size-5" />
            </Link>
          </div>
          <div className="relative min-h-56">
            <Image src="/demo/gastgeberin-kraeuter.jpg" alt="Gastgeberin zeigt Kräuter" fill sizes="(max-width: 1024px) 100vw, 400px" className="object-cover" />
          </div>
        </div>
        <div className="card flex flex-col bg-sand-light p-7 sm:p-9">
          <QrCode className="size-9 text-forest" />
          <h2 className="mt-4 text-2xl font-bold">{t.home.partnerTeaser}</h2>
          <p className="mt-2 text-muted">{t.home.partnerTeaserSub}</p>
          <Link href="/partner" className="btn-secondary mt-auto self-start">
            {t.footer.partners} <ArrowRight className="size-5" />
          </Link>
        </div>
      </section>

      {/* ── Kategorien ───────────────────────────────────────────────────── */}
      <section className="container-page mt-16">
        <h2 className="sr-only">{t.search.category}</h2>
        <ul className="flex flex-wrap justify-center gap-2">
          {cats.map((c) => (
            <li key={c.slug}>
              <Link href={`/erlebnisse?kat=${c.slug}`} className="chip">
                <CategoryIcon name={c.icon} className="size-4 text-olive" />
                {catName(c)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Newsletter ───────────────────────────────────────────────────── */}
      <section className="container-page mt-16">
        <div className="card grid items-center gap-6 p-7 sm:p-9 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">{t.home.newsletter}</h2>
            <p className="mt-2 text-muted">{t.home.newsletterSub}</p>
          </div>
          <NewsletterForm locale={locale} />
        </div>
      </section>
    </>
  );
}
