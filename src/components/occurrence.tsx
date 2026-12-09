import Link from "next/link";
import { CalendarDays, Clock, MapPin, Users, BadgeCheck } from "lucide-react";
import type { OccurrenceCard } from "@/lib/queries";
import type { Availability } from "@/lib/availability";
import type { Dict } from "@/lib/i18n/de";
import { formatDayShort, formatTime } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { CategoryIcon } from "./icons";
import { Avatar, OfferImage } from "./media";
import { FavoriteButton } from "./favorite-button";

const TZ = "Europe/Berlin";

export function bookingLabel(a: Availability, t: Dict) {
  const b = t.occ.booking;
  if (a.bookingState === "few") return b.few(a.free);
  return b[a.bookingState] as string;
}

const TONE: Record<string, string> = {
  available: "bg-good-bg text-good",
  few: "bg-amber-bg text-amber",
  full: "bg-sand-light text-ink/70",
  closed: "bg-sand-light text-ink/70",
  past: "bg-sand-light text-ink/60",
  completed: "bg-sand-light text-ink/60",
  cancelled: "bg-danger-bg text-danger",
};

export function BookingPill({ a, t, className = "" }: { a: Availability; t: Dict; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[13px] font-semibold ${TONE[a.bookingState]} ${className}`}>
      {bookingLabel(a, t)}
    </span>
  );
}

const EXEC_TONE: Record<string, string> = {
  cancelled: "text-danger",
  guaranteed: "text-good",
  confirmed: "text-good",
  min_reached: "text-good",
  open: "text-amber",
};

export function ExecutionNote({ a, min, t, guaranteed }: { a: Availability; min: number; t: Dict; guaranteed: boolean }) {
  if (a.executionState === "cancelled") return null;
  const showMin = !guaranteed && min > 1;
  return (
    <span className={`inline-flex items-center gap-1 text-[13px] font-medium ${EXEC_TONE[a.executionState]}`}>
      {(a.executionState === "confirmed" || a.executionState === "guaranteed" || a.executionState === "min_reached") && <BadgeCheck className="size-3.5" />}
      {t.occ.exec[a.executionState]}
      {showMin && a.executionState === "open" && <span className="font-normal text-muted">· {t.occ.minNote(min)}</span>}
    </span>
  );
}

export function Price({ cents, currency, t, locale, size = "md" }: { cents: number; currency: string; t: Dict; locale: string; size?: "md" | "lg" }) {
  if (cents === 0) {
    return <span className={`font-display font-bold text-olive ${size === "lg" ? "text-2xl" : "text-xl"}`}>{t.occ.free}</span>;
  }
  return (
    <span className="text-right leading-tight">
      <span className={`block font-display font-bold text-ink ${size === "lg" ? "text-3xl" : "text-[22px]"}`}>{formatMoney(cents, currency, locale)}</span>
      <span className="block text-xs text-muted">{t.occ.perPerson}</span>
    </span>
  );
}

function CategoryBadge({ o, locale }: { o: OccurrenceCard; locale: string }) {
  return (
    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-paper/95 px-3 py-1.5 text-[13px] font-semibold text-ink shadow-sm">
      <CategoryIcon name={o.category.icon} className="size-3.5" />
      {locale === "en" ? o.category.nameEn : o.category.nameDe}
    </span>
  );
}

function ImageFlags({ o, t }: { o: OccurrenceCard; t: Dict }) {
  const illustrative = o.offer.images[0]?.illustrative;
  if (!o.offer.isDemo && !illustrative) return null;
  return (
    <span className="absolute bottom-2 left-3 flex gap-1.5">
      {o.offer.isDemo && <span className="rounded bg-ink/70 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">{t.occ.demo}</span>}
      {illustrative && <span className="rounded bg-ink/55 px-1.5 py-0.5 text-[11px] text-white">{t.occ.illustrative}</span>}
    </span>
  );
}

/** Karte im Raster (Startseite, Gastgeberprofil). */
export function OccurrenceTile({ o, t, locale }: { o: OccurrenceCard; t: Dict; locale: string }) {
  const href = `/erlebnis/${o.offer.slug}?termin=${o.id}`;
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-float)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-sage">
        <OfferImage image={o.offer.images[0]} className="transition-transform duration-500 group-hover:scale-[1.03]" />
        <CategoryBadge o={o} locale={locale} />
        <FavoriteButton slug={o.offer.slug} className="absolute top-2.5 right-2.5" />
        <ImageFlags o={o} t={t} />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-[21px] leading-tight font-bold">
          <Link href={href} className="after:absolute after:inset-0 hover:text-forest">
            {o.offer.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[15px] text-muted">{o.offer.shortDescription}</p>
        <div className="mt-3 flex items-center gap-2.5">
          <Avatar name={o.organizer.name} src={o.organizer.avatarPath} size={36} />
          <div className="min-w-0 text-sm leading-tight">
            <div className="truncate font-semibold">
              {t.occ.with} {o.organizer.name}
            </div>
            {o.organizer.tagline && <div className="truncate text-[13px] text-muted">{o.organizer.tagline}</div>}
          </div>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3.5">
          <div className="min-w-0 space-y-0.5 text-sm">
            <div className="flex items-center gap-1.5 font-medium">
              <CalendarDays className="size-4 text-olive" />
              {formatDayShort(o.startsAt, TZ, locale)}, {formatTime(o.startsAt, TZ, locale)}
            </div>
            <div className="flex items-center gap-1.5 text-muted">
              <MapPin className="size-4 text-olive" />
              {o.place.name}
              {o.distanceKm !== null && <span>· {Math.round(o.distanceKm)} km</span>}
            </div>
            <div className={`pt-0.5 text-[13px] font-semibold ${o.avail.bookingState === "few" ? "text-amber" : o.avail.bookingState === "available" ? "text-good" : "text-muted"}`}>
              {bookingLabel(o.avail, t)}
            </div>
          </div>
          <Price cents={o.priceCents} currency={o.currency} t={t} locale={locale} />
        </div>
      </div>
    </article>
  );
}

/** Zeile in der Listenansicht (Erlebnisübersicht). */
export function OccurrenceRow({ o, t, locale }: { o: OccurrenceCard; t: Dict; locale: string }) {
  const href = `/erlebnis/${o.offer.slug}?termin=${o.id}`;
  return (
    <article className="card group relative grid overflow-hidden sm:grid-cols-[minmax(0,300px)_1fr]">
      <div className="relative aspect-[16/9] bg-sage sm:aspect-auto sm:min-h-[190px]">
        <OfferImage image={o.offer.images[0]} sizes="(max-width: 640px) 100vw, 300px" />
        <CategoryBadge o={o} locale={locale} />
        <FavoriteButton slug={o.offer.slug} className="absolute top-2.5 right-2.5" />
        <ImageFlags o={o} t={t} />
      </div>
      <div className="flex min-w-0 flex-col gap-2 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-xl leading-snug font-bold sm:text-[22px]">
              <Link href={href} className="after:absolute after:inset-0 hover:text-forest">
                {o.offer.title}
              </Link>
            </h3>
            <p className="mt-1 line-clamp-2 text-[15px] text-muted">{o.offer.shortDescription}</p>
          </div>
          <Price cents={o.priceCents} currency={o.currency} t={t} locale={locale} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CalendarDays className="size-4 text-olive" />
            {formatDayShort(o.startsAt, TZ, locale)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4 text-olive" />
            {formatTime(o.startsAt, TZ, locale)} – {formatTime(o.endsAt, TZ, locale)}
            {locale === "de" ? " Uhr" : ""}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 text-olive" />
            {o.place.name}
            {o.distanceKm !== null && <span className="text-muted">· {Math.round(o.distanceKm)} km</span>}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <Users className="size-4 text-olive" />
            {t.occ.seatsOf(o.avail.taken, o.maxParticipants)}
          </span>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5">
            <Avatar name={o.organizer.name} src={o.organizer.avatarPath} size={34} />
            <div className="text-sm leading-tight">
              <div className="font-semibold">
                {t.occ.with} {o.organizer.name}
              </div>
              {o.organizer.tagline && <div className="text-[13px] text-muted">{o.organizer.tagline}</div>}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <BookingPill a={o.avail} t={t} />
            <ExecutionNote a={o.avail} min={o.minParticipants} t={t} guaranteed={o.guaranteed} />
          </div>
        </div>
      </div>
    </article>
  );
}

/** Kompakte Terminkarte für den Kalender (angelehnt an Kurspläne). */
export function OccurrenceSlot({ o, t, locale }: { o: OccurrenceCard; t: Dict; locale: string }) {
  const cancelled = o.avail.bookingState === "cancelled";
  return (
    <Link
      href={`/erlebnis/${o.offer.slug}?termin=${o.id}`}
      className={`block rounded-xl border bg-paper p-3 text-left transition-colors hover:border-olive ${cancelled ? "border-danger/30 opacity-70" : "border-line"}`}
    >
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="font-bold text-forest">{formatTime(o.startsAt, TZ, locale)}</span>
        <span className="font-semibold">{o.priceCents === 0 ? t.occ.free : formatMoney(o.priceCents, o.currency, locale)}</span>
      </div>
      <div className={`mt-1 text-[15px] leading-snug font-semibold ${cancelled ? "line-through" : ""}`}>{o.offer.title}</div>
      <div className="mt-1 flex items-center gap-1 text-[13px] text-muted">
        <CategoryIcon name={o.category.icon} className="size-3.5" />
        {o.place.name}
      </div>
      <div className="mt-2 text-[12.5px] leading-snug text-muted">{t.occ.seatsOf(o.avail.taken, o.maxParticipants)}</div>
      <div className="mt-2 flex flex-wrap gap-1">
        <BookingPill a={o.avail} t={t} className="!px-2 !py-0.5 !text-[12px]" />
      </div>
      {!cancelled && (
        <div className="mt-1.5">
          <ExecutionNote a={o.avail} min={o.minParticipants} t={t} guaranteed={o.guaranteed} />
        </div>
      )}
    </Link>
  );
}
