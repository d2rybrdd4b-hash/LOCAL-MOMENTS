import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, History } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { countAcceptances, getCurrentLegal, legalDoc, listLegalVersions, type LegalKey } from "@/lib/legal";
import { formatDateTime } from "@/lib/time";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { LegalText } from "@/components/legal-text";
import { publishLegal } from "@/actions/legal";

export const metadata = { title: "Rechtstext bearbeiten" };

export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const user = await requireAdmin();
  if (user.role !== "admin") redirect("/admin?fehler=rechte");
  const { key } = await params;
  const doc = legalDoc(key);
  if (!doc) notFound();
  const [cur, versions] = await Promise.all([getCurrentLegal(doc.key as LegalKey), listLegalVersions(doc.key as LegalKey)]);
  const acks = cur.publishedAt && cur.material ? await countAcceptances(doc.key as LegalKey, cur.version) : null;
  const tz = "Europe/Berlin";
  return (
    <div className="space-y-5">
      <Link href="/admin/rechtstexte" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> Alle Rechtstexte</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{cur.title}</h1>
          <p className="text-muted">
            Version {cur.version} · {cur.publishedAt ? `veröffentlicht ${formatDateTime(cur.publishedAt, tz)}` : "Ausgangsfassung (Entwurf)"}
            {acks !== null ? ` · ${acks} Bestätigung${acks === 1 ? "" : "en"}` : ""}
          </p>
        </div>
        <a href={doc.path} target="_blank" rel="noopener" className="btn-secondary btn-sm"><ExternalLink className="size-4" /> Öffentliche Seite ansehen</a>
      </div>

      <ActionForm action={publishLegal} className="card space-y-4 p-5">
        <h2 className="text-xl font-bold">Neue Version {cur.version + 1} erstellen</h2>
        <input type="hidden" name="key" value={doc.key} />
        <div>
          <label className="label" htmlFor="title">Titel</label>
          <input id="title" name="title" className="field" defaultValue={cur.title} maxLength={120} required />
          <FieldError name="title" />
        </div>
        <div>
          <label className="label" htmlFor="body">Text</label>
          <textarea id="body" name="body" rows={22} className="field font-mono text-sm" defaultValue={cur.body} required />
          <p className="mt-1 text-xs text-muted">
            Format: Absätze mit einer Leerzeile trennen · <code>## Überschrift</code> · <code>- Aufzählung</code> · <code>**fett**</code> · <code>[Linktext](/pfad)</code>. Platzhalter in [eckigen Klammern] vor dem Livebetrieb ersetzen.
          </p>
          <FieldError name="body" />
        </div>
        <div>
          <label className="label" htmlFor="note">Was hat sich geändert? (für Protokoll und Versionsliste)</label>
          <input id="note" name="note" className="field" maxLength={300} placeholder="z. B. Hosting-Anbieter ergänzt" required />
          <FieldError name="note" />
        </div>
        {doc.audience && (
          <label className="flex items-start gap-2 rounded-xl border border-line p-3 text-sm">
            <input type="checkbox" name="material" className="mt-1 accent-forest" />
            <span>
              <strong>Wesentliche Änderung</strong> – {doc.audience === "hosts" ? "Gastgeber" : "Angemeldete Nutzer"} sehen beim nächsten Besuch einen Hinweis und bestätigen die neue Fassung.
              Für reine Korrekturen (Tippfehler, Formulierung) nicht ankreuzen.
            </span>
          </label>
        )}
        <div className="flex justify-end border-t border-line pt-4">
          <SubmitButton>Version {cur.version + 1} veröffentlichen</SubmitButton>
        </div>
      </ActionForm>

      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold"><History className="size-5" /> Versionen</h2>
        <ol className="divide-y divide-line text-sm">
          {versions.map((v) => (
            <li key={v.id} className="py-3">
              <details>
                <summary className="cursor-pointer">
                  <strong>Version {v.version}</strong> · {formatDateTime(v.publishedAt, tz)}
                  {v.material && <span className="ml-2 rounded-full bg-amber-bg px-2 py-0.5 text-xs font-semibold text-amber">Bestätigung angefordert</span>}
                  <span className="block text-muted">{v.note}</span>
                </summary>
                <div className="prose-aoc mt-3 rounded-xl bg-cream p-4"><LegalText body={v.body} /></div>
              </details>
            </li>
          ))}
          <li className="py-3"><strong>Version 1</strong> · Ausgangsfassung (Entwurf)</li>
        </ol>
      </section>
    </div>
  );
}
