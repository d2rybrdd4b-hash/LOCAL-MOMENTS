import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { Archive, CalendarDays, ExternalLink, Trash2 } from "lucide-react";
import { db } from "@/db";
import { categories, places } from "@/db/schema";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { loadOwnOffer, offerChecklist, regionTimezone } from "@/lib/offers";
import { ownOccurrences } from "@/lib/dashboard";
import { getCategories, getPlaces } from "@/lib/queries";
import { addDaysLocal, formatDayShort, formatTime, localParts } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { StepBasics, StepImages, StepPlace, StepReview, StepTerms, WizardSteps, WIZARD_STEPS } from "@/components/offer-wizard";
import { OccurrenceForm } from "@/components/occurrence-form";
import { CapacityBar, ExecBadge, StatusBadge } from "@/components/dashboard-ui";
import { archiveOffer, deleteDraft } from "@/actions/offers";

export const metadata = { title: "Angebot bearbeiten" };

const MSG: Record<string, [string, boolean]> = {
  eingereicht: ["Eingereicht! Wir prüfen dein Angebot und melden uns per E-Mail.", true],
  veroeffentlicht: ["Dein Treffen ist veröffentlicht.", true],
  kopie: ["Kopie angelegt. Bilder und Termine wurden nicht übernommen.", true],
  geloescht: ["Termin gelöscht.", true],
  "fehler=archiv": ["Archivieren nicht möglich: Es gibt kommende Termine mit Reservierungen. Bitte sage diese zuerst ab.", false],
  "fehler=termine": ["Löschen nicht möglich: Es gibt bereits Termine. Archiviere das Angebot stattdessen.", false],
};

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser({ verified: true });
  const offer = await loadOwnOffer(user, id);
  if (!offer) notFound();
  const tab = sp.schritt === "termine" ? "termine" : "edit";
  const step = Math.min(5, Math.max(1, Number(sp.schritt) || (offer.status === "draft" ? 1 : 5)));
  const [cats, placeList, host, tz] = await Promise.all([getCategories(), getPlaces(), getHostProfileForUser(offer.ownerUserId), regionTimezone(offer.regionId)]);
  const [place] = await db.select().from(places).where(eq(places.id, offer.placeId));
  const [category] = await db.select().from(categories).where(eq(categories.id, offer.categoryId));
  const msgKey = Object.keys(MSG).find((k) => (k.includes("=") ? sp[k.split("=")[0]] === k.split("=")[1] : sp[k] !== undefined));
  const checklist = offerChecklist(offer);
  const maxReached = offer.meetingPoint ? 5 : 2;
  const locked = ["suspended", "archived", "rejected"].includes(offer.status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/dashboard/angebote" className="text-sm text-muted hover:underline">← Meine Angebote</Link>
          <h1 className="mt-1 text-3xl font-bold break-words">{offer.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <StatusBadge status={offer.status} /> {offer.type === "meetup" ? "Kostenloses Treffen" : `Erlebnis · ${formatMoney(offer.priceCents, offer.currency)} p. P.`}
            {offer.isDemo && <span className="rounded bg-ink/70 px-1.5 text-[11px] font-semibold text-white uppercase">Demo</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/erlebnis/${offer.slug}${offer.status === "published" ? "" : "?vorschau=1"}`} className="btn btn-secondary btn-sm" target="_blank">
            <ExternalLink className="size-4" /> {offer.status === "published" ? "Öffentlich ansehen" : "Vorschau"}
          </Link>
          {offer.status === "draft" ? (
            <form action={deleteDraft}>
              <input type="hidden" name="id" value={offer.id} />
              <button className="btn btn-ghost btn-sm text-danger"><Trash2 className="size-4" /> Entwurf löschen</button>
            </form>
          ) : offer.status !== "archived" ? (
            <form action={archiveOffer}>
              <input type="hidden" name="id" value={offer.id} />
              <button className="btn btn-ghost btn-sm"><Archive className="size-4" /> Archivieren</button>
            </form>
          ) : null}
        </div>
      </div>
      {msgKey && <p className={`rounded-xl p-3 text-sm font-medium ${MSG[msgKey][1] ? "bg-good-bg text-good" : "bg-danger-bg text-danger"}`} role="status">{MSG[msgKey][0]}</p>}
      {offer.reviewNote && ["changes_requested", "rejected", "suspended"].includes(offer.status) && (
        <p className="rounded-xl bg-amber-bg p-3 text-sm text-amber"><strong>Rückmeldung der Prüfung:</strong> {offer.reviewNote}</p>
      )}

      <div className="flex gap-1 border-b border-line">
        <Link href={`/dashboard/angebote/${offer.id}?schritt=${step}`} className={`-mb-px border-b-2 px-4 py-2.5 font-semibold ${tab === "edit" ? "border-forest text-forest" : "border-transparent text-muted"}`}>Angebot bearbeiten</Link>
        <Link href={`/dashboard/angebote/${offer.id}?schritt=termine`} className={`-mb-px flex items-center gap-1.5 border-b-2 px-4 py-2.5 font-semibold ${tab === "termine" ? "border-forest text-forest" : "border-transparent text-muted"}`}><CalendarDays className="size-4" /> Termine</Link>
      </div>

      {tab === "edit" ? (
        locked ? (
          <p className="card p-5 text-muted">Dieses Angebot ist {offer.status === "archived" ? "archiviert" : "gesperrt"} und kann nicht bearbeitet werden. Du kannst es duplizieren.</p>
        ) : (
          <>
            <WizardSteps offerId={offer.id} step={step} maxReached={maxReached} />
            <section className="card p-5 sm:p-7">
              <h2 className="mb-4 text-2xl font-bold">{step}. {WIZARD_STEPS[step - 1]}</h2>
              {step === 1 && <StepBasics offer={offer} type={offer.type} categories={cats} />}
              {step === 2 && <StepPlace offer={offer} places={placeList} />}
              {step === 3 && <StepTerms offer={offer} />}
              {step === 4 && <StepImages offer={offer} />}
              {step === 5 && <StepReview offer={offer} place={place} category={category} hostApproved={host ? host.status === "approved" : null} />}
            </section>
          </>
        )
      ) : (
        <TermineTab offerId={offer.id} tz={tz} offer={offer} checklistOk={checklist.every((c) => c.ok)} locked={locked} />
      )}
    </div>
  );
}

async function TermineTab({ offerId, tz, offer, checklistOk, locked }: { offerId: string; tz: string; offer: NonNullable<Awaited<ReturnType<typeof loadOwnOffer>>>; checklistOk: boolean; locked: boolean }) {
  const user = await requireUser();
  const now = new Date();
  const list = await ownOccurrences(offer.ownerUserId === user.id ? user.id : offer.ownerUserId, { offerId, includeCancelled: true, order: "asc" });
  const upcoming = list.filter((o) => o.occ.endsAt > now);
  const past = list.filter((o) => o.occ.endsAt <= now).reverse();
  const tomorrow = addDaysLocal(localParts(now, tz).date, 1);
  return (
    <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <section className="card p-5">
        <h2 className="text-xl font-bold">Kommende Termine</h2>
        {offer.status !== "published" && <p className="mt-2 rounded-xl bg-cream p-3 text-sm">Termine werden öffentlich sichtbar, sobald das Angebot veröffentlicht ist.</p>}
        {upcoming.length === 0 ? (
          <p className="mt-3 text-muted">Noch keine kommenden Termine.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {upcoming.map((o) => (
              <li key={o.occ.id}>
                <Link href={`/dashboard/termine/${o.occ.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:bg-cream/60">
                  <span className="w-40">
                    <span className="block font-semibold">{formatDayShort(o.occ.startsAt, tz)}</span>
                    <span className="text-sm text-muted">{formatTime(o.occ.startsAt, tz)}–{formatTime(o.occ.endsAt, tz)}{o.occ.seriesId ? " · Serie" : ""}</span>
                  </span>
                  <CapacityBar taken={o.avail.activeSeats} max={o.occ.maxParticipants} min={o.occ.minParticipants} />
                  <span className="ml-auto"><ExecBadge a={o.avail} status={o.occ.status} min={o.occ.minParticipants} /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {past.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold text-muted">Vergangene Termine ({past.length})</summary>
            <ul className="mt-2 divide-y divide-line">
              {past.map((o) => (
                <li key={o.occ.id}>
                  <Link href={`/dashboard/termine/${o.occ.id}`} className="flex items-center justify-between py-2 text-sm hover:bg-cream/60">
                    <span>{formatDayShort(o.occ.startsAt, tz)}, {formatTime(o.occ.startsAt, tz)}</span>
                    <span className="text-muted">{o.avail.activeSeats} Teilnehmende · {o.occ.status === "cancelled" ? "abgesagt" : "durchgeführt"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
      <section className="card p-5">
        <h2 className="mb-4 text-xl font-bold">Termin hinzufügen</h2>
        {locked ? (
          <p className="text-muted">Für dieses Angebot können keine Termine angelegt werden.</p>
        ) : !offer.meetingPoint ? (
          <p className="text-muted">Bitte zuerst Ort und Treffpunkt (Schritt 2) ausfüllen.</p>
        ) : (
          <>
            {!checklistOk && <p className="mb-3 rounded-xl bg-cream p-3 text-sm">Tipp: Das Angebot ist noch nicht vollständig. Termine kannst du trotzdem schon planen.</p>}
            <OccurrenceForm offer={offer} defaultDate={tomorrow} />
          </>
        )}
      </section>
    </div>
  );
}
