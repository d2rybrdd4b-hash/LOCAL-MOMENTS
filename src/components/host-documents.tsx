import { FileText, Trash2, Upload } from "lucide-react";
import type { hostDocuments } from "@/db/schema";
import { ActionForm, FieldError, SubmitButton } from "./action-form";
import { deleteHostDocument, uploadHostDocument } from "@/actions/host";

export const DOC_LABEL: Record<string, string> = {
  identity: "Identitätsnachweis",
  business_registration: "Gewerbe / Freiberuf / Verein",
  qualification: "Qualifikation / Zertifikat",
  permit: "Genehmigung",
  insurance: "Haftpflichtversicherung",
  other: "Sonstiges",
};
const STATUS: Record<string, [string, string]> = {
  pending: ["In Prüfung", "bg-amber-bg text-amber"],
  accepted: ["Akzeptiert", "bg-good-bg text-good"],
  rejected: ["Abgelehnt", "bg-danger-bg text-danger"],
};

export function DocumentList({ docs }: { docs: (typeof hostDocuments.$inferSelect)[] }) {
  if (!docs.length) return <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">Noch keine Nachweise hochgeladen.</p>;
  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-paper">
      {docs.map((d) => (
        <li key={d.id} className="flex items-center gap-3 p-3">
          <FileText className="size-5 shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{d.label}</p>
            <p className="text-xs text-muted">
              {DOC_LABEL[d.type]} · {(d.sizeBytes / 1024 / 1024).toFixed(1)} MB{d.validUntil ? ` · gültig bis ${d.validUntil.split("-").reverse().join(".")}` : ""}
            </p>
            {d.reviewNote && <p className="mt-1 text-xs text-danger">{d.reviewNote}</p>}
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[d.status][1]}`}>{STATUS[d.status][0]}</span>
          {d.status !== "accepted" && (
            <form action={deleteHostDocument}>
              <input type="hidden" name="id" value={d.id} />
              <button className="grid size-9 place-items-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger" aria-label={`${d.label} entfernen`}>
                <Trash2 className="size-4" />
              </button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}

export function DocumentUpload() {
  return (
    <ActionForm action={uploadHostDocument} className="space-y-4 rounded-xl border border-dashed border-sage-dark bg-cream/60 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="type">Art des Nachweises *</label>
          <select id="type" name="type" className="field" required defaultValue="">
            <option value="" disabled>Bitte wählen</option>
            {Object.entries(DOC_LABEL).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <FieldError name="type" />
        </div>
        <div>
          <label className="label" htmlFor="label">Bezeichnung</label>
          <input id="label" name="label" className="field" maxLength={120} placeholder="z. B. Gewerbeanmeldung 2024" />
        </div>
        <div>
          <label className="label" htmlFor="file">Datei *</label>
          <input id="file" name="file" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp" className="field py-2 text-sm" />
          <p className="hint">PDF, JPG, PNG oder WebP, max. 10 MB.</p>
          <FieldError name="file" />
        </div>
        <div>
          <label className="label" htmlFor="validUntil">Gültig bis (falls zutreffend)</label>
          <input id="validUntil" name="validUntil" type="date" className="field" />
          <FieldError name="validUntil" />
        </div>
      </div>
      <SubmitButton className="btn btn-secondary">
        <Upload className="size-4" /> Hochladen
      </SubmitButton>
    </ActionForm>
  );
}
