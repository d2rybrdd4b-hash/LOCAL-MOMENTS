"use client";
import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, ChevronLeft, Info, MailCheck, Minus, Plus, Users } from "lucide-react";
import { reserve, type ReserveState } from "@/actions/booking";

export type WidgetOccurrence = {
  id: string;
  dateLabel: string;
  timeLabel: string;
  priceCents: number;
  bookable: boolean;
  free: number;
  stateLabel: string;
  stateTone: "good" | "amber" | "muted" | "danger";
  execLabel: string;
  minOpen: boolean; // Durchführung hängt noch von Mindestzahl ab
  min: number;
  decisionLabel: string | null;
};

export type WidgetStrings = {
  title: string;
  chooseDate: string;
  seats: string;
  name: string;
  email: string;
  phone: string;
  note: string;
  total: string;
  payOnSite: string;
  paymentNote: string;
  terms: string;
  submitPaid: string;
  submitFree: string;
  paidHint: string;
  next: string;
  back: string;
  review: string;
  checkMail: string;
  checkMailSub: string;
  done: string;
  doneSub: string;
  noDates: string;
  minOpenText: string; // enthält {min}
  errors: Record<string, string>;
  free: string;
  perPerson: string;
};

const fmt = (c: number, locale: string) =>
  new Intl.NumberFormat(locale === "en" ? "en-IE" : "de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);

const TONE = { good: "text-good", amber: "text-amber", muted: "text-muted", danger: "text-danger" };

export function BookingWidget({
  occurrences,
  initialId,
  s,
  locale,
  requiresPhone,
  paymentTerms,
  cancellationPolicy,
  hostName,
  prefill,
}: {
  occurrences: WidgetOccurrence[];
  initialId?: string;
  s: WidgetStrings;
  locale: string;
  requiresPhone: boolean;
  paymentTerms: string | null;
  cancellationPolicy: string | null;
  hostName: string;
  prefill: { name: string; email: string } | null;
}) {
  const firstBookable = occurrences.find((o) => o.id === initialId && o.bookable) ?? occurrences.find((o) => o.bookable);
  const [occId, setOccId] = useState(firstBookable?.id ?? "");
  const [seats, setSeats] = useState(1);
  const [step, setStep] = useState(1);
  const [contact, setContact] = useState({ name: prefill?.name ?? "", email: prefill?.email ?? "", phone: "", note: "" });
  const [state, action, pending] = useActionState<ReserveState, FormData>(reserve, null);
  const idem = useMemo(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()).slice(2)), []);
  const occ = occurrences.find((o) => o.id === occId);
  const maxSeats = Math.max(1, Math.min(10, occ?.free ?? 1));
  const isFree = (occ?.priceCents ?? 0) === 0;

  if (state?.ok) {
    return (
      <div className="space-y-3 text-center" role="status">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-good-bg text-good">
          {state.status === "active" ? <Check className="size-7" /> : <MailCheck className="size-7" />}
        </span>
        <h3 className="text-2xl font-bold">{state.status === "active" ? s.done : s.checkMail}</h3>
        <p className="text-muted">{state.status === "active" ? s.doneSub : s.checkMailSub}</p>
        <p className="rounded-xl bg-sand-light px-3 py-2 text-sm">
          {locale === "en" ? "Reservation no." : "Reservierungsnummer"}: <strong>{state.code}</strong>
          <br />
          {state.email}
        </p>
        {state.status === "active" && (
          <Link href="/konto#reservierungen" className="btn-secondary w-full">
            {locale === "en" ? "My reservations" : "Meine Reservierungen"}
          </Link>
        )}
      </div>
    );
  }

  if (occurrences.length === 0 || !firstBookable) {
    return <p className="rounded-xl bg-sand-light p-4 text-muted">{s.noDates}</p>;
  }

  const err = state && !state.ok ? state : null;
  const errorMsg = err ? (err.error === "invalid" && err.fields ? Object.values(err.fields)[0] : (s.errors[err.error] ?? s.errors.invalid)) : null;

  return (
    <form action={action} noValidate>
      <input type="hidden" name="occurrenceId" value={occId} />
      <input type="hidden" name="seats" value={seats} />
      <input type="hidden" name="idempotencyKey" value={idem} />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {step >= 3 && (
        <>
          <input type="hidden" name="name" value={contact.name} />
          <input type="hidden" name="email" value={contact.email} />
          <input type="hidden" name="phone" value={contact.phone} />
          <input type="hidden" name="note" value={contact.note} />
        </>
      )}

      <ol className="mb-4 flex items-center gap-1.5" aria-label="Fortschritt">
        {[1, 2, 3, 4].map((n) => (
          <li key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? "bg-forest" : "bg-sage"}`} aria-current={n === step ? "step" : undefined}>
            <span className="sr-only">Schritt {n} von 4</span>
          </li>
        ))}
      </ol>

      {step === 1 && (
        <fieldset>
          <legend className="mb-2 flex items-center gap-2 font-semibold">
            <CalendarDays className="size-5 text-olive" /> {s.chooseDate}
          </legend>
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {occurrences.map((o) => (
              <label
                key={o.id}
                className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 transition ${occId === o.id ? "border-forest bg-forest-50 ring-1 ring-forest" : "border-line bg-paper"} ${o.bookable ? "" : "cursor-not-allowed opacity-55"}`}
              >
                <span className="flex items-start gap-3">
                  <input type="radio" name="_occ" value={o.id} disabled={!o.bookable} checked={occId === o.id} onChange={() => (setOccId(o.id), setSeats(1))} className="mt-1 size-4 accent-forest" />
                  <span>
                    <span className="block font-semibold">{o.dateLabel}</span>
                    <span className="block text-sm text-muted">{o.timeLabel}</span>
                    <span className={`block text-[13px] font-semibold ${TONE[o.stateTone]}`}>{o.stateLabel}</span>
                    <span className="block text-[12.5px] text-muted">{o.execLabel}</span>
                  </span>
                </span>
                <span className="text-right text-sm font-semibold whitespace-nowrap">{o.priceCents ? fmt(o.priceCents, locale) : s.free}</span>
              </label>
            ))}
          </div>
          <button type="button" className="btn-primary mt-4 w-full" disabled={!occ?.bookable} onClick={() => setStep(2)}>
            {s.next}
          </button>
        </fieldset>
      )}

      {step === 2 && occ && (
        <div>
          <p className="mb-3 text-sm text-muted">
            {occ.dateLabel} · {occ.timeLabel}
          </p>
          <div className="flex items-center justify-between rounded-xl border border-line p-3">
            <span className="flex items-center gap-2 font-semibold" id="seats-label">
              <Users className="size-5 text-olive" /> {s.seats}
            </span>
            <div className="flex items-center gap-3" role="group" aria-labelledby="seats-label">
              <button type="button" className="grid size-11 place-items-center rounded-full border border-line hover:bg-sage" onClick={() => setSeats((n) => Math.max(1, n - 1))} aria-label="Weniger">
                <Minus className="size-4" />
              </button>
              <output className="w-6 text-center text-xl font-bold" aria-live="polite">
                {seats}
              </output>
              <button type="button" className="grid size-11 place-items-center rounded-full border border-line hover:bg-sage disabled:opacity-40" disabled={seats >= maxSeats} onClick={() => setSeats((n) => Math.min(maxSeats, n + 1))} aria-label="Mehr">
                <Plus className="size-4" />
              </button>
            </div>
          </div>
          <p className="mt-2 text-[13px] text-muted">{locale === "en" ? `Max. ${maxSeats} available` : `Max. ${maxSeats} verfügbar`}</p>
          {!isFree && (
            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
              <span className="font-semibold">{s.total}</span>
              <span className="font-display text-2xl font-bold">{fmt(occ.priceCents * seats, locale)}</span>
            </div>
          )}
          {occ.minOpen && (
            <p className="mt-3 flex gap-2 rounded-xl bg-amber-bg p-3 text-[13.5px] text-amber">
              <Info className="mt-0.5 size-4 shrink-0" />
              {s.minOpenText.replace("{min}", String(occ.min))}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setStep(1)}>
              <ChevronLeft className="size-4" /> {s.back}
            </button>
            <button type="button" className="btn-primary flex-1" onClick={() => setStep(3)}>
              {s.next}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="bw-name">{s.name} *</label>
            <input id="bw-name" className="field" autoComplete="name" required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} aria-invalid={!!err?.fields?.name} />
          </div>
          <div>
            <label className="label" htmlFor="bw-email">{s.email} *</label>
            <input id="bw-email" type="email" inputMode="email" className="field" autoComplete="email" required value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} aria-invalid={!!err?.fields?.email} />
          </div>
          {requiresPhone && (
            <div>
              <label className="label" htmlFor="bw-phone">{s.phone} *</label>
              <input id="bw-phone" type="tel" inputMode="tel" className="field" autoComplete="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="bw-note">{s.note}</label>
            <textarea id="bw-note" rows={2} maxLength={500} className="field" value={contact.note} onChange={(e) => setContact({ ...contact, note: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setStep(2)}>
              <ChevronLeft className="size-4" /> {s.back}
            </button>
            <button
              type="button"
              className="btn-primary flex-1"
              disabled={contact.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(contact.email) || (requiresPhone && contact.phone.trim().length < 5)}
              onClick={() => setStep(4)}
            >
              {s.review}
            </button>
          </div>
        </div>
      )}

      {step === 4 && occ && (
        <div className="space-y-3">
          <dl className="space-y-1.5 rounded-xl bg-sand-light p-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">{s.chooseDate}</dt><dd className="text-right font-medium">{occ.dateLabel}, {occ.timeLabel}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">{s.seats}</dt><dd className="font-medium">{seats}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">{locale === "en" ? "Host" : "Gastgeber"}</dt><dd className="text-right font-medium">{hostName}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">{s.name}</dt><dd className="text-right font-medium">{contact.name}, {contact.email}</dd></div>
            <div className="flex justify-between gap-3 border-t border-line pt-1.5">
              <dt className="font-semibold">{s.total}</dt>
              <dd className="font-display text-xl font-bold">{isFree ? s.free : fmt(occ.priceCents * seats, locale)}</dd>
            </div>
          </dl>
          {!isFree && (
            <div className="rounded-xl border border-line p-3 text-[13.5px]">
              <p className="font-semibold">{s.payOnSite}</p>
              <p className="text-muted">{s.paymentNote}</p>
              {paymentTerms && <p className="mt-1 text-muted">{paymentTerms}</p>}
            </div>
          )}
          {cancellationPolicy && <p className="text-[13px] text-muted">{cancellationPolicy}</p>}
          {occ.minOpen && <p className="rounded-xl bg-amber-bg p-3 text-[13.5px] text-amber">{s.minOpenText.replace("{min}", String(occ.min))}</p>}
          <label className="flex items-start gap-2.5 text-[14px]">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 size-5 shrink-0 accent-forest" />
            <span>
              {s.terms}{" "}
              <a href="/teilnahmebedingungen" target="_blank" className="underline">
                {locale === "en" ? "Terms" : "Teilnahmebedingungen"}
              </a>
            </span>
          </label>
          {errorMsg && (
            <p className="rounded-xl bg-danger-bg p-3 text-sm font-medium text-danger" role="alert">
              {errorMsg}
            </p>
          )}
          <button className="btn-primary w-full text-[17px]" disabled={pending}>
            {pending ? "…" : isFree ? s.submitFree : s.submitPaid}
          </button>
          {!isFree && <p className="text-center text-[12.5px] text-muted">{s.paidHint}</p>}
          <button type="button" className="btn-ghost w-full" onClick={() => setStep(3)}>
            <ChevronLeft className="size-4" /> {s.back}
          </button>
        </div>
      )}
    </form>
  );
}
