import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  BadgeCheck,
  Backpack,
  CalendarX,
  Clock,
  CloudSun,
  Flag,
  Globe,
  ListChecks,
  MapPin,
  Mountain,
  ShieldCheck,
  Users,
  Wallet,
  Baby,
  Info,
  ExternalLink,
} from "lucide-react";
import { db } from "@/db";
import { questions, users } from "@/db/schema";
import { getDict } from "@/lib/i18n";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { firstName, getDefaultRegion, getOfferBySlug, getOfferOccurrences, getPlaces } from "@/lib/queries";
import { formatDateLong, formatDayShort, formatDuration, formatTime, formatDateTime } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { appUrl } from "@/config/brand";
import { OfferImage, Avatar } from "@/components/media";
import { CategoryIcon } from "@/components/icons";
import { FavoriteButton } from "@/components/favorite-button";
import { ShareButton } from "@/components/share-button";
import { BookingWidget, type WidgetOccurrence } from "@/components/booking-widget";
import { RegionMap } from "@/components/region-map";
import { bookingLabel } from "@/components/occurrence";
import { askQuestion, answerQuestion } from "@/actions/community";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ termin?: string; frage?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const row = await getOfferBySlug(slug);
  if (!row || row.offer.status !== "published") return { title: "Erlebnis", robots: { index: false } };
  const img = row.offer.images.find((i) => !i.path.startsWith("illustration:"));
  return {
    title: `${row.offer.title} in ${row.place.name}`,
    description: row.offer.shortDescription,
    alternates: { canonical: `/erlebnis/${row.offer.slug}` },
    openGraph: { title: row.offer.title, description: row.offer.shortDescription, images: [{ url: `/api/karte/${row.offer.slug}?format=og`, width: 1200, height: 630, alt: img?.alt ?? row.offer.title }], type: "website" },
    robots: row.offer.isDemo ? { index: false } : undefined,
  };
}

export default async function OfferPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const row = await getOfferBySlug(slug);
  if (!row) notFound();
  const { offer, place, cat, host, owner, region } = row;
  const user = await getCurrentUser();
  const isOwner = !!user && user.id === offer.ownerUserId;
  if (offer.status !== "published" && !isOwner && !isStaff(user)) notFound();

  const { t, locale } = await getDict();
  const tz = region.timezone;
  const occs = await getOfferOccurrences(offer.id);
  const isMeetup = offer.type === "meetup";
  const organizerName = host ? host.displayName : firstName(owner.name);
  const verified = host?.status === "approved";
  const minPrice = occs.length ? Math.min(...occs.map((o) => o.priceCents)) : offer.priceCents;
  const places = await getPlaces();
  const qs = offer.questionsEnabled
    ? await db
        .select({ q: questions, name: users.name })
        .from(questions)
        .innerJoin(users, eq(questions.userId, users.id))
        .where(and(eq(questions.offerId, offer.id), eq(questions.hidden, false)))
        .orderBy(asc(questions.createdAt))
    : [];

  const tone = (s: string): WidgetOccurrence["stateTone"] => (s === "available" ? "good" : s === "few" ? "amber" : s === "cancelled" ? "danger" : "muted");
  const widgetOccs: WidgetOccurrence[] = occs.map((o) => ({
    id: o.id,
    dateLabel: formatDateLong(o.startsAt, tz, locale),
    timeLabel: `${formatTime(o.startsAt, tz, locale)} – ${formatTime(o.endsAt, tz, locale)}${locale === "de" ? " Uhr" : ""}`,
    priceCents: o.priceCents,
    bookable: o.avail.bookable,
    free: o.avail.free,
    stateLabel: `${bookingLabel(o.avail, t)} · ${t.occ.seatsOf(o.avail.taken, o.maxParticipants)}`,
    stateTone: tone(o.avail.bookingState),
    execLabel: t.occ.exec[o.avail.executionState] + (o.avail.executionState === "open" && o.decisionDeadline ? ` · ${locale === "en" ? "decision by" : "Entscheidung bis"} ${formatDateTime(o.decisionDeadline, tz, locale)}` : ""),
    minOpen: o.avail.executionState === "open",
    min: o.minParticipants,
    decisionLabel: o.decisionDeadline ? formatDateTime(o.decisionDeadline, tz, locale) : null,
  }));

  const b = t.book;
  const widgetStrings = {
    title: b.title,
    chooseDate: b.chooseDate,
    seats: b.seats,
    name: b.name,
    email: b.email,
    phone: b.phone,
    note: b.note,
    total: b.total,
    payOnSite: b.payOnSite,
    paymentNote: t.detail.paymentNote,
    terms: b.terms,
    submitPaid: b.submitPaid,
    submitFree: b.submitFree,
    paidHint: b.paidHint,
    next: b.next,
    back: b.back,
    review: b.review,
    checkMail: b.checkMail,
    checkMailSub: b.checkMailSub(30),
    done: b.done,
    doneSub: b.doneSub,
    noDates: t.detail.noDates,
    minOpenText: b.minOpen(999).replace("999", "{min}"),
    errors: b.errors as Record<string, string>,
    free: t.occ.free,
    perPerson: t.occ.perPerson,
  };

  // Strukturierte Daten (Schema.org/Event) für bevorstehende, nicht abgesagte Termine
  const jsonLd = occs
    .filter((o) => o.status !== "cancelled")
    .slice(0, 10)
    .map((o) => ({
      "@context": "https://schema.org",
      "@type": "Event",
      name: offer.title,
      description: offer.shortDescription,
      startDate: o.startsAt.toISOString(),
      endDate: o.endsAt.toISOString(),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: offer.meetingPoint, address: { "@type": "PostalAddress", addressLocality: place.name, addressRegion: region.name, addressCountry: region.countryCode }, geo: { "@type": "GeoCoordinates", latitude: offer.lat, longitude: offer.lng } },
      image: offer.images.filter((i) => !i.path.startsWith("illustration:")).map((i) => appUrl(i.path)),
      organizer: { "@type": host ? "Organization" : "Person", name: organizerName, url: host && verified ? appUrl(`/gastgeber/${host.slug}`) : undefined },
      offers: { "@type": "Offer", price: (o.priceCents / 100).toFixed(2), priceCurrency: o.currency, availability: o.avail.bookable ? "https://schema.org/InStock" : "https://schema.org/SoldOut", url: appUrl(`/erlebnis/${offer.slug}?termin=${o.id}`) },
      maximumAttendeeCapacity: o.maxParticipants,
      remainingAttendeeCapacity: o.avail.free,
    }));

  const facts: [React.ReactNode, string, React.ReactNode][] = [
    [<MapPin key="i" />, t.detail.meetingPoint, <>{offer.meetingPoint}<br /><span className="text-muted">{offer.address ?? place.name}</span></>],
    [<Clock key="i" />, t.detail.duration, formatDuration(offer.durationMinutes, locale)],
    ...(offer.difficulty ? [[<Mountain key="i" />, t.detail.difficulty, t.detail.diff[offer.difficulty]] as [React.ReactNode, string, React.ReactNode]] : []),
    [<Users key="i" />, t.detail.participants, occs[0] ? t.detail.minMax(occs[0].minParticipants, occs[0].maxParticipants) : "–"],
    [<Globe key="i" />, t.detail.language, offer.languages.map((l) => ({ de: "Deutsch", en: "English", tr: "Türkçe", it: "Italiano", fr: "Français" })[l] ?? l).join(", ")],
    ...(offer.minAge || offer.ageNote ? [[<Baby key="i" />, t.detail.age, [offer.minAge ? t.detail.minAge(offer.minAge) : null, offer.ageNote].filter(Boolean).join(" · ")] as [React.ReactNode, string, React.ReactNode]] : []),
    ...(offer.requirements ? [[<Info key="i" />, t.detail.requirements, offer.requirements] as [React.ReactNode, string, React.ReactNode]] : []),
    ...(offer.bring.length ? [[<Backpack key="i" />, t.detail.bring, <ul key="l" className="list-disc pl-4">{offer.bring.map((x) => <li key={x}>{x}</li>)}</ul>] as [React.ReactNode, string, React.ReactNode]] : []),
    ...(isMeetup
      ? [[<Wallet key="i" />, t.detail.ownCosts, offer.ownCosts ?? "–"] as [React.ReactNode, string, React.ReactNode]]
      : [[<Wallet key="i" />, t.detail.payment, <><strong>{t.detail.paymentNote}</strong>{offer.paymentTerms && <><br />{offer.paymentTerms}</>}</>] as [React.ReactNode, string, React.ReactNode]]),
    ...(offer.cancellationPolicy ? [[<CalendarX key="i" />, t.detail.cancellation, offer.cancellationPolicy] as [React.ReactNode, string, React.ReactNode]] : []),
    ...(offer.weatherPolicy ? [[<CloudSun key="i" />, t.detail.weather, offer.weatherPolicy] as [React.ReactNode, string, React.ReactNode]] : []),
  ];

  return (
    <div className="container-page pt-5 pb-28 lg:pb-10">
      {jsonLd.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}

      {offer.status !== "published" && (
        <p className="mb-4 rounded-xl bg-amber-bg p-3 text-sm font-medium text-amber">
          Vorschau – dieses Angebot ist noch nicht öffentlich (Status: {offer.status}).
        </p>
      )}
      {offer.isDemo && (
        <p className="mb-4 rounded-xl bg-sand-light p-3 text-sm text-ink/80">
          <strong>Demo-Angebot:</strong> Gastgeber, Termine und Bilder sind fiktive Beispiele zur Veranschaulichung. Es findet keine echte Veranstaltung statt.
        </p>
      )}

      <nav aria-label="Brotkrumen" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link href={isMeetup ? "/treffen" : "/erlebnisse"} className="inline-flex items-center gap-1 hover:text-ink">
          <ArrowLeft className="size-4" /> {isMeetup ? t.nav.meetups : t.nav.explore}
        </Link>
        <span aria-hidden>›</span>
        <Link href={`/erlebnisse?ort=${place.slug}`} className="hover:text-ink">{place.name}</Link>
        <span aria-hidden>›</span>
        <Link href={`/erlebnisse?kat=${cat.slug}`} className="hover:text-ink">{locale === "en" ? cat.nameEn : cat.nameDe}</Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          {/* Galerie */}
          <div className={`grid gap-2 ${offer.images.length > 1 ? "sm:grid-cols-[2fr_1fr]" : ""}`}>
            <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] bg-sage sm:aspect-[16/8]">
              <OfferImage image={offer.images[0]} priority sizes="(max-width: 1024px) 100vw, 760px" />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-paper/95 px-3 py-1.5 text-sm font-semibold">
                <CategoryIcon name={cat.icon} /> {locale === "en" ? cat.nameEn : cat.nameDe}
              </span>
              <FavoriteButton slug={offer.slug} className="absolute top-3 right-3" />
              {offer.images[0]?.illustrative && <span className="absolute bottom-2 left-3 rounded bg-ink/55 px-1.5 py-0.5 text-[11px] text-white">{t.occ.illustrative}</span>}
            </div>
            {offer.images.length > 1 && (
              <div className="hidden grid-rows-2 gap-2 sm:grid">
                {offer.images.slice(1, 3).map((img) => (
                  <div key={img.path} className="relative overflow-hidden rounded-[var(--radius-card)] bg-sage">
                    <OfferImage image={img} sizes="300px" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[34px] leading-[1.1] font-bold sm:text-[44px]">{offer.title}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-muted">
                <span className="inline-flex items-center gap-1"><MapPin className="size-4" /> {place.name}</span>
                {offer.difficulty && <span className="inline-flex items-center gap-1"><Mountain className="size-4" /> {t.detail.diff[offer.difficulty]}</span>}
                <span className="inline-flex items-center gap-1"><Clock className="size-4" /> {formatDuration(offer.durationMinutes, locale)}</span>
                <span>{t.detail.setting[offer.setting]}</span>
              </p>
            </div>
            <div className="text-right">
              {minPrice === 0 ? (
                <span className="font-display text-3xl font-bold text-olive">{t.occ.free}</span>
              ) : (
                <>
                  <span className="block font-display text-4xl font-bold">{formatMoney(minPrice, offer.currency, locale)}</span>
                  <span className="text-sm text-muted">{t.occ.perPerson}</span>
                </>
              )}
            </div>
          </div>

          {/* Organisator */}
          <div className="card mt-5 flex items-center gap-3 p-4">
            <Avatar name={organizerName} src={host?.avatarPath} size={52} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 font-semibold">
                {isMeetup ? t.detail.organizer : t.occ.with} {organizerName}
                {verified && (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-good">
                    <BadgeCheck className="size-4" /> {t.detail.verified}
                  </span>
                )}
              </p>
              <p className="text-sm text-muted">{host?.tagline ?? (isMeetup ? "Privates Treffen" : "")}</p>
              {verified && host?.verifiedScope && (
                <p className="mt-0.5 text-[12.5px] text-muted">
                  {t.detail.verifiedScope} {host.verifiedScope}. Die Freigabe ist keine Garantie für die Durchführung.
                </p>
              )}
            </div>
            {host && verified && (
              <Link href={`/gastgeber/${host.slug}`} className="btn-secondary btn-sm shrink-0">
                Profil
              </Link>
            )}
          </div>
          {isMeetup && <p className="mt-3 rounded-xl bg-sage/60 p-3 text-sm">{t.detail.freeMeetupNote}</p>}

          <section className="mt-8">
            <h2 className="text-2xl font-bold">{t.detail.about}</h2>
            <div className="mt-3 max-w-prose space-y-3 text-[16.5px] leading-relaxed whitespace-pre-line">{offer.description}</div>
          </section>

          {offer.included.length > 0 && (
            <section className="mt-6 rounded-[var(--radius-card)] bg-sage/50 p-5">
              <h2 className="flex items-center gap-2 font-sans text-lg font-bold"><ListChecks className="size-5 text-forest" /> {t.detail.included}</h2>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {offer.included.map((x) => (
                  <li key={x} className="flex items-start gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-good" /> {x}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-6">
            <dl className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-paper">
              {facts.map(([icon, label, value]) => (
                <div key={label} className="grid gap-1 p-4 sm:grid-cols-[220px_1fr] sm:gap-4">
                  <dt className="flex items-center gap-2.5 font-semibold [&>svg]:size-5 [&>svg]:text-olive">{icon}{label}</dt>
                  <dd className="text-[15px]">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-8 grid gap-4 md:grid-cols-[1fr_1.2fr] md:items-start">
            <div>
              <h2 className="text-2xl font-bold">{t.detail.meetingPoint}</h2>
              <p className="mt-2 font-semibold">{offer.meetingPoint}</p>
              <p className="text-muted">{offer.address ?? place.name}</p>
              <a href={`https://www.openstreetmap.org/?mlat=${offer.lat}&mlon=${offer.lng}#map=15/${offer.lat}/${offer.lng}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-forest underline">
                {t.detail.map} <ExternalLink className="size-4" />
              </a>
            </div>
            <RegionMap
              compact
              bounds={{ south: offer.lat - 0.12, north: offer.lat + 0.12, west: offer.lng - 0.18, east: offer.lng + 0.18 }}
              places={places.filter((p) => Math.abs(p.lat - offer.lat) < 0.12 && Math.abs(p.lng - offer.lng) < 0.18)}
              markers={[{ id: offer.id, lat: offer.lat, lng: offer.lng, title: offer.meetingPoint, href: "#", sub: place.name, free: isMeetup }]}
            />
          </section>

          {offer.questionsEnabled && (
            <section className="mt-10" id="fragen">
              <h2 className="text-2xl font-bold">{t.detail.questions}</h2>
              <p className="text-sm text-muted">Nur für organisatorische Fragen. Keine Kontaktdaten posten – Beiträge werden moderiert.</p>
              <ul className="mt-4 space-y-3">
                {qs.map(({ q, name }) => (
                  <li key={q.id} className="card p-4">
                    <p className="text-sm font-semibold">{firstName(name)} fragt:</p>
                    <p>{q.body}</p>
                    {q.answer ? (
                      <p className="mt-2 rounded-lg bg-sage/60 p-2.5 text-[15px]"><strong>{organizerName}:</strong> {q.answer}</p>
                    ) : isOwner ? (
                      <form action={answerQuestion} className="mt-2 flex gap-2">
                        <input type="hidden" name="questionId" value={q.id} />
                        <input name="answer" required minLength={2} maxLength={600} className="field" placeholder="Antwort schreiben …" />
                        <button className="btn-primary btn-sm">Antworten</button>
                      </form>
                    ) : (
                      <p className="mt-1 text-sm text-muted">Noch keine Antwort.</p>
                    )}
                    <Link href={`/melden?typ=question&id=${q.id}`} className="mt-1 inline-block text-xs text-muted underline">Melden</Link>
                  </li>
                ))}
              </ul>
              {user ? (
                user.emailVerifiedAt ? (
                  <form action={askQuestion} className="mt-4 space-y-2">
                    <input type="hidden" name="offerId" value={offer.id} />
                    <label htmlFor="q-body" className="label">Deine Frage</label>
                    <textarea id="q-body" name="body" required minLength={5} maxLength={600} rows={3} className="field" />
                    <button className="btn-secondary">Frage senden</button>
                    {sp.frage === "ok" && <p className="text-sm text-good" role="status">Danke! Deine Frage wurde veröffentlicht.</p>}
                    {sp.frage === "limit" && <p className="text-sm text-danger" role="alert">Bitte warte etwas, bevor du weitere Fragen stellst.</p>}
                  </form>
                ) : (
                  <p className="mt-4 text-sm text-muted">Bitte bestätige zuerst deine E-Mail-Adresse, um Fragen zu stellen.</p>
                )
              ) : (
                <p className="mt-4 text-sm"><Link href={`/anmelden?next=/erlebnis/${offer.slug}%23fragen`} className="font-semibold text-forest underline">Anmelden</Link>, um eine Frage zu stellen.</p>
              )}
            </section>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-5 text-sm">
            <ShareButton url={appUrl(`/erlebnis/${offer.slug}`)} title={offer.title} label={t.detail.share} copied={t.detail.copied} />
            <Link href={`/melden?typ=offer&id=${offer.id}`} className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
              <Flag className="size-4" /> {t.detail.report}
            </Link>
          </div>
        </div>

        {/* Buchungsmodul */}
        <aside id="reservieren" className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-sans text-xl font-bold">
              {isMeetup ? (locale === "en" ? "Join" : "Dabei sein") : t.book.title}
            </h2>
            {offer.type === "meetup" && !user?.emailVerifiedAt ? (
              <div className="rounded-xl bg-sage/60 p-4 text-sm">
                <p className="font-semibold">{locale === "en" ? "Free meetups: verified account required" : "Kostenlose Treffen: bestätigtes Konto nötig"}</p>
                <p className="mt-1 text-ink/80">
                  {locale === "en"
                    ? "To protect everyone, you can join free meetups with a verified account. Your data stays private – the organizer only sees your first name."
                    : "Zum Schutz aller Teilnehmenden kannst du kostenlosen Treffen mit bestätigtem Konto beitreten. Deine Daten bleiben privat."}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {user ? (
                    <Link href="/konto?hinweis=verifizieren" className="btn btn-primary btn-sm">{locale === "en" ? "Verify email" : "E-Mail bestätigen"}</Link>
                  ) : (
                    <>
                      <Link href={`/anmelden?next=/erlebnis/${offer.slug}`} className="btn btn-primary btn-sm">{locale === "en" ? "Log in" : "Anmelden"}</Link>
                      <Link href={`/registrieren?next=/erlebnis/${offer.slug}`} className="btn btn-secondary btn-sm">{locale === "en" ? "Create account" : "Konto erstellen"}</Link>
                    </>
                  )}
                </div>
              </div>
            ) : (
            <BookingWidget
              occurrences={widgetOccs}
              initialId={sp.termin}
              s={widgetStrings}
              locale={locale}
              requiresPhone={offer.requiresPhone}
              paymentTerms={offer.paymentTerms}
              cancellationPolicy={offer.cancellationPolicy}
              hostName={organizerName}
              prefill={user ? { name: user.name, email: user.email } : null}
            />
            )}
            <ul className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[13px]">
              <li className="flex items-start gap-2"><Wallet className="size-5 shrink-0 text-olive" /><span><strong className="block">{locale === "en" ? "No prepayment" : "Keine Vorkasse"}</strong><span className="text-muted">{locale === "en" ? "Pay on site" : "Zahlung vor Ort"}</span></span></li>
              <li className="flex items-start gap-2"><ShieldCheck className="size-5 shrink-0 text-olive" /><span><strong className="block">{verified ? t.detail.verified : locale === "en" ? "Moderated" : "Moderiert"}</strong><span className="text-muted">{verified ? (locale === "en" ? "Within stated scope" : "Im angegebenen Umfang") : locale === "en" ? "Community rules" : "Community-Regeln"}</span></span></li>
            </ul>
          </div>
          {occs.some((o) => o.status === "cancelled") && (
            <p className="mt-3 text-sm text-muted">
              {occs.filter((o) => o.status === "cancelled").map((o) => (
                <span key={o.id} className="block">{formatDayShort(o.startsAt, tz, locale)}: {t.occ.exec.cancelled}{o.cancelReason ? ` – ${o.cancelReason}` : ""}</span>
              ))}
            </p>
          )}
        </aside>
      </div>

      {/* Mobile: gut erreichbarer Reservierungsbutton */}
      <div className="fixed inset-x-0 bottom-[68px] z-30 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <span className="leading-tight">
            <span className="block font-display text-xl font-bold">{minPrice === 0 ? t.occ.free : formatMoney(minPrice, offer.currency, locale)}</span>
            {minPrice > 0 && <span className="text-xs text-muted">{t.occ.perPerson}</span>}
          </span>
          <a href="#reservieren" className="btn-primary flex-1">{isMeetup ? (locale === "en" ? "Join" : "Dabei sein") : t.book.title}</a>
        </div>
      </div>
    </div>
  );
}
