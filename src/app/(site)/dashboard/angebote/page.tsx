import Link from "next/link";
import { Copy, Plus } from "lucide-react";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { ownOccurrences, ownOffers } from "@/lib/dashboard";
import { formatMoney } from "@/lib/money";
import { OfferImage } from "@/components/media";
import { StatusBadge } from "@/components/dashboard-ui";
import { EmptyState } from "@/components/section";
import { duplicateOffer } from "@/actions/offers";

export const metadata = { title: "Meine Angebote" };

const MSG: Record<string, string> = { archiviert: "Angebot archiviert.", geloescht: "Entwurf gelöscht." };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser({ verified: true });
  const host = await getHostProfileForUser(user.id);
  const [list, occs] = await Promise.all([ownOffers(user.id), ownOccurrences(user.id, { from: new Date() })]);
  const msg = Object.keys(MSG).find((k) => sp[k]);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Meine Angebote</h1>
        <div className="flex flex-wrap gap-2">
          {host && <Link href="/dashboard/angebote/neu?typ=erlebnis" className="btn btn-primary"><Plus className="size-4" /> Neues Erlebnis</Link>}
          <Link href="/dashboard/angebote/neu?typ=treffen" className="btn btn-secondary"><Plus className="size-4" /> Kostenloses Treffen</Link>
        </div>
      </div>
      {msg && <p className="mb-4 rounded-xl bg-good-bg p-3 text-sm font-medium text-good" role="status">{MSG[msg]}</p>}
      {list.length === 0 ? (
        <EmptyState
          title="Noch keine Angebote"
          sub={host ? "Lege dein erstes Erlebnis an. Es bleibt ein Entwurf, bis du es zur Prüfung einreichst." : "Organisiere ein kostenloses Treffen – oder werde Gastgeber für kostenpflichtige Erlebnisse."}
          action={<Link href={host ? "/dashboard/angebote/neu?typ=erlebnis" : "/dashboard/angebote/neu?typ=treffen"} className="btn btn-primary">Jetzt anlegen</Link>}
        />
      ) : (
        <ul className="grid gap-3">
          {list.map((o) => {
            const next = occs.filter((x) => x.offer.id === o.id);
            return (
              <li key={o.id} className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                <Link href={`/dashboard/angebote/${o.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-sage">
                    <OfferImage image={o.images[0]} sizes="96px" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-semibold">{o.title}</span>
                    <span className="block text-sm text-muted">
                      {o.type === "meetup" ? "Kostenloses Treffen" : `${formatMoney(o.priceCents, o.currency)} p. P.`} · {next.length} kommende {next.length === 1 ? "Termin" : "Termine"}
                    </span>
                    {o.reviewNote && ["changes_requested", "rejected", "suspended"].includes(o.status) && <span className="mt-1 block text-sm text-amber">Hinweis: {o.reviewNote}</span>}
                  </span>
                </Link>
                <div className="flex items-center gap-2 sm:justify-end">
                  <StatusBadge status={o.status} />
                  <Link href={`/dashboard/angebote/${o.id}?schritt=termine`} className="btn btn-ghost btn-sm">Termine</Link>
                  {o.status === "published" && <Link href={`/erlebnis/${o.slug}`} className="btn btn-ghost btn-sm">Ansehen</Link>}
                  <form action={duplicateOffer}>
                    <input type="hidden" name="id" value={o.id} />
                    <button className="btn btn-ghost btn-sm" title="Als neuen Entwurf kopieren"><Copy className="size-4" /> Duplizieren</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
