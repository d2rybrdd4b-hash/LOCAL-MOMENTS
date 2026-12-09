import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, ArrowLeft, Check, ImagePlus, Info } from "lucide-react";
import type { Category, Offer, Place } from "@/db/schema";
import { ActionForm, FieldError, SubmitButton } from "./action-form";
import { saveOffer, submitOffer } from "@/actions/offers";
import { formatMoney } from "@/lib/money";
import { offerChecklist, MAX_IMAGES } from "@/lib/offers";

export const WIZARD_STEPS = ["Grundlagen", "Ort & Ablauf", "Leistungen & Bedingungen", "Bilder", "Prüfen & einreichen"];

export function WizardSteps({ offerId, step, maxReached }: { offerId?: string; step: number; maxReached: number }) {
  return (
    <ol className="flex gap-1 overflow-x-auto pb-1" aria-label="Schritte">
      {WIZARD_STEPS.map((s, i) => {
        const n = i + 1;
        const active = n === step;
        const can = !!offerId && n <= maxReached;
        const cls = `flex items-center gap-2 rounded-xl px-3 py-2 text-sm whitespace-nowrap ${active ? "bg-forest text-white font-semibold" : can ? "hover:bg-sage text-ink" : "text-muted"}`;
        const inner = (
          <>
            <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${active ? "bg-white text-forest" : "bg-sage text-forest"}`}>{n}</span>
            {s}
          </>
        );
        return (
          <li key={s} aria-current={active ? "step" : undefined}>
            {can && !active ? (
              <Link href={`/dashboard/angebote/${offerId}?schritt=${n}`} className={cls}>
                {inner}
              </Link>
            ) : (
              <span className={cls}>{inner}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Nav({ step, hasId }: { step: number; hasId: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
      {step > 1 ? (
        <SubmitButton className="btn btn-ghost" name="nav" value="back">
          <ArrowLeft className="size-4" /> Zurück
        </SubmitButton>
      ) : (
        <span />
      )}
      <div className="flex gap-2">
        {hasId && (
          <SubmitButton className="btn btn-secondary" name="nav" value="stay">
            Als Entwurf speichern
          </SubmitButton>
        )}
        <SubmitButton name="nav" value="next">
          {hasId ? "Speichern & weiter" : "Entwurf anlegen & weiter"}
        </SubmitButton>
      </div>
    </div>
  );
}

const T = ({ label, name, hint, children, req }: { label: string; name: string; hint?: string; children: React.ReactNode; req?: boolean }) => (
  <div>
    <label className="label" htmlFor={name}>
      {label} {req && "*"}
    </label>
    {children}
    {hint && <p className="hint">{hint}</p>}
    <FieldError name={name} />
  </div>
);

export function StepBasics({ offer, type, categories }: { offer: Offer | null; type: "experience" | "meetup"; categories: Category[] }) {
  const cats = type === "meetup" ? categories.filter((c) => !c.requiresProfessional) : categories;
  return (
    <ActionForm action={saveOffer} className="space-y-5">
      {offer && <input type="hidden" name="id" value={offer.id} />}
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="step" value="1" />
      <T label={type === "meetup" ? "Name des Treffens" : "Name des Erlebnisses"} name="title" req hint="Konkret und ehrlich, z. B. „Sonnenaufgangswanderung zum Breitenberg“.">
        <input id="title" name="title" className="field" required minLength={5} maxLength={90} defaultValue={offer?.title ?? ""} />
      </T>
      <T label="Kategorie" name="categoryId" req hint={type === "meetup" ? "Risikoreiche Aktivitäten (z. B. geführte Bergtouren) sind nur für geprüfte Gastgeber möglich." : undefined}>
        <select id="categoryId" name="categoryId" className="field" required defaultValue={offer?.categoryId ?? ""}>
          <option value="" disabled>Bitte wählen</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameDe}
              {c.requiresProfessional ? " (Qualifikation erforderlich)" : ""}
            </option>
          ))}
        </select>
      </T>
      <T label="Kurzbeschreibung" name="shortDescription" req hint="Ein Satz für Übersichten (20–160 Zeichen).">
        <input id="shortDescription" name="shortDescription" className="field" required minLength={20} maxLength={160} defaultValue={offer?.shortDescription ?? ""} />
      </T>
      <T label="Beschreibung" name="description" req hint="Ablauf, Besonderheiten, für wen es passt. Mindestens 100 Zeichen. Keine Werbeversprechen, die du nicht halten kannst.">
        <textarea id="description" name="description" rows={8} className="field" required minLength={100} maxLength={4000} defaultValue={offer?.description ?? ""} />
      </T>
      <Nav step={1} hasId={!!offer} />
    </ActionForm>
  );
}

export function StepPlace({ offer, places }: { offer: Offer; places: Place[] }) {
  const coords = offer.meetingPoint ? `${offer.lat.toFixed(5)}, ${offer.lng.toFixed(5)}` : "";
  return (
    <ActionForm action={saveOffer} className="space-y-5">
      <input type="hidden" name="id" value={offer.id} />
      <input type="hidden" name="step" value="2" />
      <div className="grid gap-5 sm:grid-cols-2">
        <T label="Ort" name="placeId" req>
          <select id="placeId" name="placeId" className="field" required defaultValue={offer.placeId}>
            {places.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </T>
        <T label="Drinnen oder draußen?" name="setting" req>
          <select id="setting" name="setting" className="field" defaultValue={offer.setting}>
            <option value="outdoor">Draußen</option>
            <option value="indoor">Drinnen</option>
            <option value="mixed">Beides</option>
          </select>
        </T>
      </div>
      <T label="Öffentlicher Treffpunkt" name="meetingPoint" req hint="z. B. „Parkplatz Talstation Breitenbergbahn“. Bitte keine private Wohnadresse.">
        <input id="meetingPoint" name="meetingPoint" className="field" required minLength={5} maxLength={200} defaultValue={offer.meetingPoint} />
      </T>
      <div className="grid gap-5 sm:grid-cols-2">
        <T label="Adresse (optional)" name="address">
          <input id="address" name="address" className="field" maxLength={200} defaultValue={offer.address ?? ""} />
        </T>
        <T label="Koordinaten des Treffpunkts (optional)" name="coords" hint="Für die Karte, z. B. 47.5696, 10.7004. Leer = Ortsmitte.">
          <input id="coords" name="coords" className="field" inputMode="decimal" defaultValue={coords} placeholder="47.5696, 10.7004" />
        </T>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <T label="Dauer (Minuten)" name="durationMinutes" req>
          <input id="durationMinutes" name="durationMinutes" type="number" min={15} max={1440} step={15} className="field" defaultValue={offer.durationMinutes} />
        </T>
        <T label="Anspruch" name="difficulty">
          <select id="difficulty" name="difficulty" className="field" defaultValue={offer.difficulty ?? ""}>
            <option value="">Keine Angabe</option>
            <option value="easy">Leicht</option>
            <option value="medium">Mittel</option>
            <option value="hard">Anspruchsvoll</option>
          </select>
        </T>
        <T label="Mindestalter" name="minAge">
          <input id="minAge" name="minAge" type="number" min={0} max={99} className="field" defaultValue={offer.minAge ?? ""} />
        </T>
      </div>
      <T label="Hinweis zum Alter (optional)" name="ageNote">
        <input id="ageNote" name="ageNote" className="field" maxLength={160} defaultValue={offer.ageNote ?? ""} placeholder="z. B. Kinder unter 14 nur in Begleitung" />
      </T>
      <T label="Voraussetzungen" name="requirements" hint="Kondition, Trittsicherheit, Vorkenntnisse …">
        <textarea id="requirements" name="requirements" rows={3} className="field" maxLength={600} defaultValue={offer.requirements ?? ""} />
      </T>
      <fieldset>
        <legend className="label">Sprachen *</legend>
        <div className="flex flex-wrap gap-2">
          {[["de", "Deutsch"], ["en", "Englisch"], ["fr", "Französisch"], ["it", "Italienisch"]].map(([v, l]) => (
            <label key={v} className="chip cursor-pointer has-[:checked]:border-forest has-[:checked]:bg-sage">
              <input type="checkbox" name="languages" value={v} defaultChecked={offer.languages.includes(v)} className="accent-forest" /> {l}
            </label>
          ))}
        </div>
        <FieldError name="languages" />
      </fieldset>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2"><input type="checkbox" name="familyFriendly" defaultChecked={offer.familyFriendly} className="accent-forest" /> Für Familien geeignet</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="rainSuitable" defaultChecked={offer.rainSuitable} className="accent-forest" /> Auch bei Regen</label>
      </div>
      <Nav step={2} hasId />
    </ActionForm>
  );
}

export function StepTerms({ offer }: { offer: Offer }) {
  const paid = offer.type === "experience";
  return (
    <ActionForm action={saveOffer} className="space-y-5">
      <input type="hidden" name="id" value={offer.id} />
      <input type="hidden" name="step" value="3" />
      {paid ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <T label="Preis pro Person (€)" name="price" req hint="Standardpreis für neue Termine. Bereits reservierte Plätze behalten ihren Preis.">
              <input id="price" name="price" className="field" inputMode="decimal" required defaultValue={offer.priceCents ? (offer.priceCents / 100).toFixed(2).replace(".", ",") : ""} placeholder="z. B. 49,00" />
            </T>
            <T label="Bezahlung vor Ort" name="paymentTerms" req hint="Wie und wann wird bezahlt?">
              <input id="paymentTerms" name="paymentTerms" className="field" maxLength={400} defaultValue={offer.paymentTerms ?? ""} placeholder="z. B. bar oder per Karte zu Beginn" />
            </T>
          </div>
          <p className="flex items-start gap-2 rounded-xl bg-cream p-3 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-forest" />
            Die Bezahlung erfolgt direkt bei dir. Über die Plattform wird keine Zahlung abgewickelt – das wird Teilnehmenden bei jedem Termin angezeigt.
          </p>
          <T label="Stornobedingungen" name="cancellationPolicy" req>
            <textarea id="cancellationPolicy" name="cancellationPolicy" rows={3} className="field" maxLength={800} defaultValue={offer.cancellationPolicy ?? ""} placeholder="z. B. Kostenlose Stornierung bis 48 Stunden vorher über den Link in der Bestätigung." />
          </T>
        </>
      ) : (
        <>
          <p className="rounded-xl bg-sage/60 p-3 text-sm">Kostenlose Treffen sind immer 0 €. Fallen eigene Ausgaben an (z. B. Verzehr, Eintritt), gib sie hier ehrlich an.</p>
          <T label="Eigene Kosten (optional)" name="ownCosts">
            <input id="ownCosts" name="ownCosts" className="field" maxLength={300} defaultValue={offer.ownCosts ?? ""} placeholder="z. B. Getränke zahlt jede:r selbst" />
          </T>
        </>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <T label={paid ? "Was ist inklusive?" : "Was ist geplant?"} name="included" hint="Ein Punkt pro Zeile.">
          <textarea id="included" name="included" rows={5} className="field" defaultValue={offer.included.join("\n")} />
        </T>
        <T label="Bitte mitbringen" name="bring" hint="Ein Punkt pro Zeile.">
          <textarea id="bring" name="bring" rows={5} className="field" defaultValue={offer.bring.join("\n")} />
        </T>
      </div>
      <T label="Bei schlechtem Wetter" name="weatherPolicy">
        <input id="weatherPolicy" name="weatherPolicy" className="field" maxLength={400} defaultValue={offer.weatherPolicy ?? ""} placeholder="z. B. Bei Gewitterwarnung sagen wir ab und informieren per E-Mail." />
      </T>
      <div className="flex flex-wrap gap-5">
        {paid && <label className="flex items-center gap-2"><input type="checkbox" name="requiresPhone" defaultChecked={offer.requiresPhone} className="accent-forest" /> Telefonnummer bei Reservierung abfragen</label>}
        <label className="flex items-center gap-2"><input type="checkbox" name="questionsEnabled" defaultChecked={offer.questionsEnabled} className="accent-forest" /> Organisatorische Fragen erlauben</label>
      </div>
      <Nav step={3} hasId />
    </ActionForm>
  );
}

export function StepImages({ offer }: { offer: Offer }) {
  return (
    <ActionForm action={saveOffer} className="space-y-5">
      <input type="hidden" name="id" value={offer.id} />
      <input type="hidden" name="step" value="4" />
      {offer.images.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {offer.images.map((img, i) => (
            <li key={img.path} className="rounded-xl border border-line bg-paper p-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-sage">
                {img.path.startsWith("illustration:") ? (
                  <span className="grid h-full place-items-center text-sm text-muted">Illustration</span>
                ) : (
                  <Image src={img.path} alt={img.alt} fill sizes="300px" unoptimized={img.path.startsWith("/media/")} className="object-cover" />
                )}
                {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-forest px-2 py-0.5 text-xs font-semibold text-white">Titelbild</span>}
                {img.illustrative && <span className="absolute right-2 bottom-2 rounded bg-ink/60 px-1.5 text-[10px] text-white">Beispielbild</span>}
              </div>
              <label className="mt-2 block text-xs font-semibold text-muted" htmlFor={`alt-${i}`}>Bildbeschreibung (für Screenreader)</label>
              <input id={`alt-${i}`} name={`alt:${img.path}`} className="field mt-1 py-2 text-sm" defaultValue={img.alt} maxLength={160} />
              <div className="mt-2 flex items-center justify-between text-sm">
                <label className="flex items-center gap-1.5"><input type="radio" name="cover" value={img.path} defaultChecked={i === 0} className="accent-forest" /> Titelbild</label>
                <label className="flex items-center gap-1.5 text-danger"><input type="checkbox" name="remove" value={img.path} className="accent-danger" /> Entfernen</label>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">{offer.type === "meetup" ? "Ohne Foto zeigen wir eine neutrale Illustration." : "Noch keine Bilder. Für Erlebnisse ist mindestens ein eigenes Foto erforderlich."}</p>
      )}
      <div className="rounded-xl border border-dashed border-sage-dark bg-cream/60 p-5">
        <label htmlFor="images" className="flex items-center gap-2 font-semibold"><ImagePlus className="size-5 text-forest" /> Bilder hochladen</label>
        <input id="images" name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="field mt-2 py-2 text-sm" />
        <p className="hint">Bis zu {MAX_IMAGES} Bilder, je max. 8 MB (JPG, PNG, WebP). Metadaten wie GPS werden entfernt. Bitte nur echte Fotos deines Angebots – keine Stockfotos, die einen falschen Eindruck erwecken.</p>
        <FieldError name="images" />
        <label className="mt-3 flex items-start gap-2 text-sm">
          <input type="checkbox" name="imageRights" className="mt-1 accent-forest" />
          <span>Ich besitze die Rechte an diesen Bildern und habe die Einwilligung erkennbar abgebildeter Personen.</span>
        </label>
        <FieldError name="imageRights" />
      </div>
      <Nav step={4} hasId />
    </ActionForm>
  );
}

export function StepReview({ offer, place, category, hostApproved }: { offer: Offer; place: Place; category: Category; hostApproved: boolean | null }) {
  const list = offerChecklist(offer);
  const complete = list.every((i) => i.ok);
  const editable = ["draft", "changes_requested"].includes(offer.status);
  return (
    <div className="space-y-5">
      <ul className="space-y-2">
        {list.map((i) => (
          <li key={i.label} className="flex items-center gap-2">
            {i.ok ? <Check className="size-5 text-good" /> : <AlertTriangle className="size-5 text-amber" />}
            <span className={i.ok ? "" : "font-semibold"}>{i.label}</span>
            {!i.ok && <Link href={`/dashboard/angebote/${offer.id}?schritt=${i.step}`} className="text-sm text-forest underline">ergänzen</Link>}
          </li>
        ))}
      </ul>
      <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-line bg-paper p-4 text-sm sm:grid-cols-2">
        <div><dt className="text-muted">Titel</dt><dd className="font-medium">{offer.title}</dd></div>
        <div><dt className="text-muted">Kategorie</dt><dd className="font-medium">{category.nameDe}</dd></div>
        <div><dt className="text-muted">Ort & Treffpunkt</dt><dd className="font-medium">{place.name} · {offer.meetingPoint || "–"}</dd></div>
        <div><dt className="text-muted">Preis</dt><dd className="font-medium">{offer.priceCents ? `${formatMoney(offer.priceCents, offer.currency)} p. P. (zahlbar vor Ort)` : "kostenlos"}</dd></div>
      </dl>
      {offer.status === "pending_review" && <p className="rounded-xl bg-amber-bg p-3 text-sm text-amber">Dein Angebot wird geprüft. Du erhältst eine E-Mail, sobald es veröffentlicht ist.</p>}
      {offer.status === "published" && <p className="rounded-xl bg-good-bg p-3 text-sm text-good">Veröffentlicht. Änderungen werden sofort übernommen und protokolliert. Bereits bestehende Reservierungen behalten ihre Bedingungen.</p>}
      {editable && (
        <ActionForm action={submitOffer} className="space-y-3">
          <input type="hidden" name="id" value={offer.id} />
          {offer.type === "experience" && hostApproved === false && (
            <p className="rounded-xl bg-cream p-3 text-sm">Hinweis: Dein Gastgeberprofil ist noch nicht freigegeben. Das Angebot wird gemeinsam mit deinem Profil geprüft.</p>
          )}
          {offer.type === "meetup" && (
            <>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="noncommercial" className="mt-1 accent-forest" />
                <span>Das Treffen ist kostenlos, nicht kommerziell, findet an einem öffentlichen Ort statt und ersetzt keine professionelle Leistung (z. B. Bergführung, Kurs).</span>
              </label>
              <FieldError name="noncommercial" />
            </>
          )}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="rules" className="mt-1 accent-forest" />
            <span>Ich habe die <Link href="/richtlinien" target="_blank" className="underline">Richtlinien</Link> gelesen. Die Angaben sind korrekt und ich führe das Angebot in eigener Verantwortung durch.</span>
          </label>
          <FieldError name="rules" />
          <div className="flex justify-end border-t border-line pt-5">
            <SubmitButton className="btn btn-primary">{offer.type === "meetup" ? "Treffen einreichen" : "Zur Prüfung einreichen"}</SubmitButton>
          </div>
          {!complete && <p className="text-right text-sm text-muted">Bitte zuerst die fehlenden Punkte ergänzen.</p>}
        </ActionForm>
      )}
    </div>
  );
}
