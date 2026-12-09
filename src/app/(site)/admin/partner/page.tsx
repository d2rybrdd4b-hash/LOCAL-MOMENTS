import Link from "next/link";
import { asc, desc, eq, gte, sql, and } from "drizzle-orm";
import { db } from "@/db";
import { partnerLinks, partners, places, visitStats } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { appUrl } from "@/config/brand";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { createPartnerLink, savePartner, togglePartnerLink } from "@/actions/admin";

export const metadata = { title: "Partner" };
const TYPES: Record<string, string> = { hotel: "Hotel", holiday_flat: "Ferienwohnung", tourist_info: "Tourist-Info", camping: "Camping", municipality: "Gemeinde", other: "Sonstiges" };
const STATUS: Record<string, string> = { applied: "Bewerbung", active: "Aktiv", paused: "Pausiert" };

function daysAgoIso(days: number) {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}

export default async function Page() {
  await requireAdmin();
  const since = daysAgoIso(30);
  const [list, links, stats, placeList] = await Promise.all([
    db.select({ p: partners, place: places.name }).from(partners).leftJoin(places, eq(partners.placeId, places.id)).orderBy(desc(partners.createdAt)),
    db.select().from(partnerLinks).orderBy(asc(partnerLinks.createdAt)),
    db.select({ source: visitStats.source, n: sql<number>`sum(${visitStats.count})::int` }).from(visitStats).where(and(gte(visitStats.day, since), sql`${visitStats.source} like 'partner:%'`)).groupBy(visitStats.source),
    db.select().from(places).orderBy(asc(places.name)),
  ]);
  const visits = new Map(stats.map((s) => [s.source.slice(8), Number(s.n)]));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Partner</h1>
        <p className="text-muted">Hotels, Ferienwohnungen und Tourist-Infos verlinken ihre Gäste auf passende Erlebnisse. Gezählt werden nur Aufrufe pro Tag und Link – keine personenbezogenen Daten.</p>
      </div>
      {list.length === 0 && <p className="card p-5 text-muted">Noch keine Partner.</p>}
      {list.map(({ p, place }) => {
        const own = links.filter((l) => l.partnerId === p.id);
        return (
          <section key={p.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{p.name} {p.isDemo && <span className="rounded bg-ink/70 px-1 text-[10px] text-white">DEMO</span>}</h2>
                <p className="text-sm text-muted">{TYPES[p.type]} · {place ?? "–"} · {p.contactName}, {p.contactEmail}</p>
                {p.message && <p className="mt-1 text-sm">„{p.message}“</p>}
              </div>
              <ActionForm action={savePartner} className="flex items-center gap-2">
                <input type="hidden" name="id" value={p.id} />
                <select name="status" defaultValue={p.status} className="field py-1.5 text-sm">{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <SubmitButton className="btn btn-ghost btn-sm">Ändern</SubmitButton>
              </ActionForm>
            </div>
            {own.length > 0 && (
              <table className="mt-4 w-full text-sm">
                <thead className="text-left text-muted"><tr><th className="py-1">Link</th><th>Ziel</th><th>Aufrufe (30 T.)</th><th /></tr></thead>
                <tbody className="divide-y divide-line">
                  {own.map((l) => (
                    <tr key={l.id} className={l.active ? "" : "opacity-50"}>
                      <td className="py-2"><span className="font-semibold">{l.label}</span><span className="block font-mono text-xs">{appUrl(`/p/${l.code}`)}</span></td>
                      <td className="font-mono text-xs">{l.targetPath}</td>
                      <td>{visits.get(l.code) ?? 0}</td>
                      <td className="text-right whitespace-nowrap">
                        <Link href={`/p/${l.code}/aushang`} target="_blank" className="btn btn-ghost btn-sm">Aushang & QR</Link>
                        <form action={togglePartnerLink} className="inline">
                          <input type="hidden" name="id" value={l.id} />
                          <button className="btn btn-ghost btn-sm">{l.active ? "Deaktivieren" : "Aktivieren"}</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <ActionForm action={createPartnerLink} className="mt-4 grid items-end gap-2 border-t border-line pt-4 sm:grid-cols-[1fr_1fr_auto]">
              <input type="hidden" name="partnerId" value={p.id} />
              <div><label className="label text-xs">Neuer Link – Bezeichnung</label><input name="label" className="field py-2" placeholder="z. B. Rezeption, Zimmermappe" /><FieldError name="label" /></div>
              <div><label className="label text-xs">Ziel (Filter)</label><input name="targetPath" className="field py-2" placeholder="/erlebnisse?ort=fuessen&radius=10" /><FieldError name="targetPath" /></div>
              <SubmitButton className="btn btn-secondary">Link anlegen</SubmitButton>
            </ActionForm>
          </section>
        );
      })}
      <section className="card p-5">
        <h2 className="mb-3 text-xl font-bold">Partner manuell anlegen</h2>
        <ActionForm action={savePartner} className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Name</label><input name="name" className="field" required /></div>
          <div><label className="label">Art</label><select name="type" className="field">{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label className="label">Ansprechpartner</label><input name="contactName" className="field" required /></div>
          <div><label className="label">E-Mail</label><input name="contactEmail" type="email" className="field" required /></div>
          <div><label className="label">Ort</label><select name="placeId" className="field"><option value="">–</option>{placeList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="flex items-end"><SubmitButton>Anlegen</SubmitButton></div>
        </ActionForm>
      </section>
    </div>
  );
}
