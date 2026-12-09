import { asc } from "drizzle-orm";
import { db } from "@/db";
import { places, regions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { savePlace } from "@/actions/admin";

export const metadata = { title: "Orte & Regionen" };

function PlaceForm({ p, regionId }: { p?: typeof places.$inferSelect; regionId: string }) {
  return (
    <ActionForm action={savePlace} className="grid gap-2 sm:grid-cols-[1fr_110px_110px_1fr]">
      {p ? <input type="hidden" name="id" value={p.id} /> : <input type="hidden" name="regionId" value={regionId} />}
      <div><label className="label text-xs">Name</label><input name="name" className="field py-2" defaultValue={p?.name} required /><FieldError name="name" /></div>
      <div><label className="label text-xs">Breite</label><input name="lat" className="field py-2" defaultValue={p?.lat} required /><FieldError name="lat" /></div>
      <div><label className="label text-xs">Länge</label><input name="lng" className="field py-2" defaultValue={p?.lng} required /></div>
      <div><label className="label text-xs">PLZ (mit Komma)</label><input name="postalCodes" className="field py-2" defaultValue={p?.postalCodes.join(", ")} /></div>
      <div className="sm:col-span-3"><label className="label text-xs">Einleitung für die Ortsseite (gegen dünne Seiten; optional)</label><input name="intro" className="field py-2" defaultValue={p?.intro ?? ""} maxLength={600} /></div>
      <div className="flex items-end"><SubmitButton className="btn btn-secondary btn-sm">{p ? "Speichern" : "Anlegen"}</SubmitButton></div>
    </ActionForm>
  );
}

export default async function Page() {
  await requireAdmin();
  const [regionList, list] = await Promise.all([db.select().from(regions), db.select().from(places).orderBy(asc(places.name))]);
  const region = regionList[0];
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Orte & Regionen</h1>
      {regionList.map((r) => (
        <p key={r.id} className="rounded-xl bg-cream p-3 text-sm">
          Region <strong>{r.name}</strong> · Zeitzone {r.timezone} · Währung {r.currency} · Sprache {r.defaultLocale}. Weitere Regionen werden derzeit per Datenbank/Seed angelegt (siehe docs/ARCHITEKTUR.md).
        </p>
      ))}
      <section className="card p-4">
        <h2 className="mb-2 text-xl font-bold">Neuer Ort</h2>
        <PlaceForm regionId={region.id} />
      </section>
      <ul className="space-y-3">
        {list.map((p) => <li key={p.id} className="card p-4"><PlaceForm p={p} regionId={region.id} /></li>)}
      </ul>
    </div>
  );
}
