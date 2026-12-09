import { eq } from "drizzle-orm";
import { db } from "@/db";
import { hostProfiles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getSetting } from "@/lib/queries";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { saveHomepage } from "@/actions/admin";

export const metadata = { title: "Startseite" };

export default async function Page() {
  await requireAdmin();
  const [hosts, featured, theme] = await Promise.all([
    db.select().from(hostProfiles).where(eq(hostProfiles.status, "approved")),
    getSetting<string[]>("featured_hosts", []),
    getSetting<{ title: string; text: string; href: string } | null>("seasonal_theme", null),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Startseite</h1>
      <p className="text-muted">Termine, Treffen und „Neu“-Bereiche der Startseite füllen sich automatisch aus echten Daten. Hier steuerst du nur redaktionelle Inhalte.</p>
      <ActionForm action={saveHomepage} className="space-y-5">
        <section className="card p-5">
          <h2 className="text-xl font-bold">Vorgestellte Gastgeber (max. 8)</h2>
          <p className="mb-3 text-sm text-muted">Nur freigegebene Gastgeber. Ohne Auswahl werden die zuletzt freigegebenen gezeigt.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {hosts.map((h) => (
              <label key={h.id} className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm">
                <input type="checkbox" name="featured" value={h.id} defaultChecked={featured.includes(h.id)} className="accent-forest" /> {h.displayName}
              </label>
            ))}
          </div>
        </section>
        <section className="card space-y-3 p-5">
          <h2 className="text-xl font-bold">Saisonthema (optional)</h2>
          <div><label className="label">Titel</label><input name="themeTitle" className="field" defaultValue={theme?.title ?? ""} placeholder="z. B. Winter im Allgäu" maxLength={80} /></div>
          <div><label className="label">Text</label><textarea name="themeText" rows={2} className="field" defaultValue={theme?.text ?? ""} maxLength={300} /></div>
          <div><label className="label">Link (intern)</label><input name="themeHref" className="field" defaultValue={theme?.href ?? ""} placeholder="/erlebnisse?art=indoor" /><FieldError name="themeHref" /></div>
          <p className="text-xs text-muted">Leerer Titel = kein Saisonthema.</p>
        </section>
        <SubmitButton>Speichern</SubmitButton>
      </ActionForm>
    </div>
  );
}
