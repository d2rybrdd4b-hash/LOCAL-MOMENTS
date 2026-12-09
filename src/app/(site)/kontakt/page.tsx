import Link from "next/link";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { sendContact } from "@/actions/public-forms";
import { brand } from "@/config/brand";

export const metadata = { title: "Kontakt & Support", alternates: { canonical: "/kontakt" } };
const TOPICS: Record<string, string> = { allgemein: "Allgemeine Frage", gastgeber: "Gastgeber werden / Gastgeber-Bereich", partner: "Partnerschaft (Hotel, Tourist-Info …)", reservierung: "Frage zu einer Reservierung", datenschutz: "Datenschutz / meine Daten" };

export default async function Page({ searchParams }: { searchParams: Promise<{ thema?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="container-page grid max-w-5xl gap-8 py-10 lg:grid-cols-[1fr_1.3fr] lg:py-14">
      <div>
        <h1 className="text-4xl font-bold">Kontakt & Support</h1>
        <p className="mt-3 text-ink/85">Wir sind ein kleines Team aus dem Allgäu und antworten in der Regel innerhalb von zwei Werktagen.</p>
        <p className="mt-4 rounded-xl bg-cream p-4 text-sm">
          <strong>Frage zu einem Erlebnis?</strong> Für Ablauf, Treffpunkt oder Bezahlung ist der Gastgeber zuständig – seine Kontaktdaten stehen in deiner
          Reservierungsbestätigung. Stornieren kannst du direkt über den Link in der E-Mail.
        </p>
        <p className="mt-4 text-sm text-muted">E-Mail: {brand.operator.email}</p>
        <p className="mt-2 text-sm text-muted">Etwas Unangemessenes entdeckt? <Link href="/melden" className="underline">Inhalt melden</Link></p>
      </div>
      <ActionForm action={sendContact} className="card space-y-4 p-6">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="name">Name *</label><input id="name" name="name" className="field" required autoComplete="name" /><FieldError name="name" /></div>
          <div><label className="label" htmlFor="email">E-Mail *</label><input id="email" name="email" type="email" className="field" required autoComplete="email" /><FieldError name="email" /></div>
        </div>
        <div>
          <label className="label" htmlFor="topic">Thema</label>
          <select id="topic" name="topic" className="field" defaultValue={TOPICS[sp.thema ?? ""] ? sp.thema : "allgemein"}>{Object.entries(TOPICS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <div><label className="label" htmlFor="message">Nachricht *</label><textarea id="message" name="message" rows={6} className="field" required minLength={10} maxLength={3000} /><FieldError name="message" /></div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="privacy" className="mt-1 accent-forest" /><span>Ich bin einverstanden, dass meine Angaben zur Beantwortung verarbeitet werden (<Link href="/datenschutz" className="underline">Datenschutz</Link>).</span></label>
        <FieldError name="privacy" />
        <SubmitButton>Nachricht senden</SubmitButton>
      </ActionForm>
    </div>
  );
}
