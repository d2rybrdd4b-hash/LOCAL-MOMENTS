import Link from "next/link";
import { BarChart3, Printer, QrCode, ShieldCheck } from "lucide-react";
import { getPlaces } from "@/lib/queries";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { applyPartner } from "@/actions/public-forms";

export const metadata = {
  title: "Partner werden – für Hotels & Tourist-Infos",
  description: "Empfehlen Sie Ihren Gästen echte Erlebnisse in der Umgebung – mit persönlichem QR-Code und Link. Kostenlos, ohne Provision.",
  alternates: { canonical: "/partner" },
};

const POINTS = [
  { icon: QrCode, t: "Persönlicher Link & QR-Code", d: "Führt Ihre Gäste direkt zu Erlebnissen im Umkreis Ihres Hauses – gefiltert nach Ort und Entfernung." },
  { icon: Printer, t: "Aushang zum Ausdrucken", d: "Fertige A4-Vorlage für Rezeption, Zimmermappe oder Frühstücksraum." },
  { icon: BarChart3, t: "Anonyme Statistik", d: "Sie sehen, wie oft Ihr Link genutzt wurde – ohne personenbezogene Daten Ihrer Gäste." },
  { icon: ShieldCheck, t: "Kostenlos in Phase 1", d: "Keine Gebühr, keine Provision, keine Vertragslaufzeit." },
];

export default async function Page() {
  const places = await getPlaces();
  return (
    <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_1fr] lg:py-14">
      <section>
        <p className="text-xs font-semibold tracking-[0.25em] text-muted uppercase">Für Hotels, Ferienwohnungen & Tourist-Infos</p>
        <h1 className="mt-3 text-4xl leading-tight font-bold sm:text-5xl">Was kann man heute hier <span className="swoosh">erleben</span>?</h1>
        <p className="mt-4 text-lg text-ink/85">Die häufigste Frage an der Rezeption – beantwortet mit echten, aktuellen Terminen aus der Region.</p>
        <ul className="mt-8 space-y-5">
          {POINTS.map((p) => (
            <li key={p.t} className="flex gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sage text-forest"><p.icon className="size-6" strokeWidth={1.7} /></span>
              <div><p className="text-lg font-semibold">{p.t}</p><p className="text-muted">{p.d}</p></div>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted">Sie möchten selbst Erlebnisse anbieten? <Link href="/gastgeber-werden" className="underline">Gastgeber werden</Link></p>
      </section>
      <ActionForm action={applyPartner} className="card space-y-4 self-start p-6">
        <h2 className="text-2xl font-bold">Partner werden</h2>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <div><label className="label" htmlFor="name">Name des Betriebs *</label><input id="name" name="name" className="field" required /><FieldError name="name" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="type">Art *</label><select id="type" name="type" className="field"><option value="hotel">Hotel / Pension</option><option value="holiday_flat">Ferienwohnung</option><option value="tourist_info">Tourist-Info</option><option value="camping">Campingplatz</option><option value="municipality">Gemeinde</option><option value="other">Sonstiges</option></select></div>
          <div><label className="label" htmlFor="placeId">Ort</label><select id="placeId" name="placeId" className="field" defaultValue=""><option value="">Bitte wählen</option>{places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div><label className="label" htmlFor="contactName">Ansprechpartner *</label><input id="contactName" name="contactName" className="field" required /><FieldError name="contactName" /></div>
          <div><label className="label" htmlFor="contactEmail">E-Mail *</label><input id="contactEmail" name="contactEmail" type="email" className="field" required /><FieldError name="contactEmail" /></div>
        </div>
        <div><label className="label" htmlFor="message">Nachricht (optional)</label><textarea id="message" name="message" rows={3} className="field" maxLength={1000} /></div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="privacy" className="mt-1 accent-forest" /><span>Ich bin einverstanden, dass die Angaben zur Bearbeitung der Anfrage verarbeitet werden (<Link href="/datenschutz" className="underline">Datenschutz</Link>).</span></label>
        <FieldError name="privacy" />
        <SubmitButton>Anfrage senden</SubmitButton>
      </ActionForm>
    </div>
  );
}
