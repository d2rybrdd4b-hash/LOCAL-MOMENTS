import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { submitReport } from "@/actions/public-forms";

export const metadata = { title: "Inhalt melden", robots: { index: false } };
const REASONS: Record<string, string> = { falsche_angaben: "Falsche oder irreführende Angaben", sicherheit: "Sicherheitsbedenken", unangemessen: "Unangemessener Inhalt / Verhalten", betrug: "Verdacht auf Betrug", datenschutz: "Datenschutz (z. B. Kontaktdaten veröffentlicht)", sonstiges: "Sonstiges" };

export default async function Page({ searchParams }: { searchParams: Promise<{ typ?: string; id?: string }> }) {
  const sp = await searchParams;
  const typ = ["offer", "host", "question"].includes(sp.typ ?? "") ? sp.typ! : "other";
  return (
    <div className="container-page max-w-2xl py-10 lg:py-14">
      <h1 className="text-4xl font-bold">Inhalt melden</h1>
      <p className="mt-3 text-ink/85">Danke, dass du hilfst, den Club sicher zu halten. Jede Meldung wird von einem Menschen geprüft. Bei akuter Gefahr wende dich bitte an den Notruf 112.</p>
      <ActionForm action={submitReport} className="card mt-6 space-y-4 p-6">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <input type="hidden" name="typ" value={typ} />
        {sp.id && <input type="hidden" name="id" value={sp.id.slice(0, 80)} />}
        {typ !== "other" && <p className="text-sm text-muted">Betrifft: {typ === "offer" ? "ein Angebot" : typ === "host" ? "ein Gastgeberprofil" : "eine Frage"}</p>}
        <div>
          <label className="label" htmlFor="reason">Grund *</label>
          <select id="reason" name="reason" className="field" defaultValue=""><option value="" disabled>Bitte wählen</option>{Object.entries(REASONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <FieldError name="reason" />
        </div>
        <div><label className="label" htmlFor="message">Beschreibung *</label><textarea id="message" name="message" rows={5} className="field" maxLength={3000} /><FieldError name="message" /></div>
        <div><label className="label" htmlFor="email">E-Mail für Rückfragen (optional)</label><input id="email" name="email" type="email" className="field" /><FieldError name="email" /></div>
        <SubmitButton>Meldung absenden</SubmitButton>
      </ActionForm>
    </div>
  );
}
