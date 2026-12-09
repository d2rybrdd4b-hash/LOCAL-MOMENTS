import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { CategoryIcon, CATEGORY_ICON_KEYS } from "@/components/icons";
import { saveCategory } from "@/actions/admin";

export const metadata = { title: "Kategorien" };

function CatForm({ c }: { c?: typeof categories.$inferSelect }) {
  return (
    <ActionForm action={saveCategory} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_140px_80px_auto]">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div><label className="label text-xs">Deutsch</label><input name="nameDe" className="field py-2" defaultValue={c?.nameDe} required /><FieldError name="nameDe" /></div>
      <div><label className="label text-xs">Englisch</label><input name="nameEn" className="field py-2" defaultValue={c?.nameEn} required /></div>
      <div>
        <label className="label text-xs">Symbol</label>
        <select name="icon" className="field py-2" defaultValue={c?.icon ?? "sparkles"}>{CATEGORY_ICON_KEYS.map((k) => <option key={k}>{k}</option>)}</select>
      </div>
      <div><label className="label text-xs">Reihenf.</label><input name="sortOrder" type="number" className="field py-2" defaultValue={c?.sortOrder ?? 100} /></div>
      <div className="flex flex-wrap items-center gap-3 pb-2 text-sm">
        <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} className="accent-forest" /> aktiv</label>
        <label className="flex items-center gap-1" title="Nur für geprüfte Gastgeber mit Qualifikation; nicht als kostenloses Treffen"><input type="checkbox" name="requiresProfessional" defaultChecked={c?.requiresProfessional} className="accent-forest" /> Qualifikation nötig</label>
        <SubmitButton className="btn btn-secondary btn-sm">{c ? "Speichern" : "Anlegen"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export default async function Page() {
  await requireAdmin();
  const list = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Kategorien</h1>
      <p className="text-muted">Kategorien werden nicht gelöscht, sondern deaktiviert – so bleiben bestehende Angebote gültig.</p>
      <ul className="space-y-3">
        {list.map((c) => (
          <li key={c.id} className="card flex gap-3 p-4">
            <span className="mt-6 grid size-9 shrink-0 place-items-center rounded-lg bg-sage text-forest"><CategoryIcon name={c.icon} /></span>
            <div className="flex-1"><CatForm c={c} /></div>
          </li>
        ))}
      </ul>
      <section className="card p-4">
        <h2 className="mb-2 text-xl font-bold">Neue Kategorie</h2>
        <CatForm />
      </section>
    </div>
  );
}
