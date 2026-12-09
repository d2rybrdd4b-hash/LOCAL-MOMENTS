import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ownReservations } from "@/lib/dashboard";
import { getDefaultRegion } from "@/lib/queries";
import { formatDayShort, formatTime } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { EmptyState } from "@/components/section";

export const metadata = { title: "Reservierungen" };

const TABS = [
  ["kommend", "Kommend"],
  ["vergangen", "Vergangen"],
  ["storniert", "Storniert"],
] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ ansicht?: string }> }) {
  const sp = await searchParams;
  const view = TABS.some(([k]) => k === sp.ansicht) ? sp.ansicht! : "kommend";
  const user = await requireUser({ verified: true });
  const region = await getDefaultRegion();
  const tz = region.timezone;
  const now = new Date();
  const list =
    view === "kommend"
      ? await ownReservations(user.id, { from: now })
      : view === "vergangen"
        ? (await ownReservations(user.id, { to: now, statuses: ["active"] })).reverse()
        : await ownReservations(user.id, { statuses: ["cancelled", "expired"] });
  return (
    <div>
      <h1 className="text-3xl font-bold">Reservierungen</h1>
      <p className="text-muted">Alle Reservierungen für deine Termine. Teilnehmerlisten findest du beim jeweiligen Termin.</p>
      <div className="mt-4 mb-4 flex gap-1 rounded-xl bg-sand-light p-1 text-sm sm:w-fit">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/dashboard/reservierungen?ansicht=${k}`} className={`flex-1 rounded-lg px-4 py-1.5 text-center font-semibold ${view === k ? "bg-forest text-white" : "text-ink/70"}`}>
            {l}
          </Link>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState title="Keine Reservierungen" sub="Hier erscheinen Reservierungen, sobald Teilnehmende einen deiner Termine reservieren." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-cream text-left text-muted">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Nr.</th>
                <th className="px-3 py-2.5 font-semibold">Name</th>
                <th className="px-3 py-2.5 font-semibold">Angebot & Termin</th>
                <th className="px-3 py-2.5 font-semibold">Personen</th>
                <th className="px-3 py-2.5 font-semibold">Vor Ort</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map(({ r, occ, offer }) => (
                <tr key={r.id} className="hover:bg-cream/50">
                  <td className="px-4 py-3 font-mono text-xs">{r.code}</td>
                  <td className="px-3 py-3 font-medium">{r.name}</td>
                  <td className="px-3 py-3">
                    <Link href={`/dashboard/termine/${occ.id}`} className="font-medium underline-offset-2 hover:underline">{offer.title}</Link>
                    <span className="block text-muted">{formatDayShort(occ.startsAt, tz)}, {formatTime(occ.startsAt, tz)}</span>
                  </td>
                  <td className="px-3 py-3">{r.seats}</td>
                  <td className="px-3 py-3">{r.totalCents ? formatMoney(r.totalCents, r.currency) : "–"}</td>
                  <td className="px-3 py-3">
                    {r.status === "active" ? (
                      <span className="rounded-full bg-good-bg px-2.5 py-0.5 text-xs font-semibold text-good">Bestätigt</span>
                    ) : r.status === "pending_verification" ? (
                      <span className="rounded-full bg-amber-bg px-2.5 py-0.5 text-xs font-semibold text-amber">E-Mail offen</span>
                    ) : (
                      <span className="rounded-full bg-sand-light px-2.5 py-0.5 text-xs font-semibold text-ink/60" title={r.cancelReason ?? undefined}>{r.status === "expired" ? "Abgelaufen" : `Storniert (${r.cancelledBy === "participant" ? "Teilnehmer" : r.cancelledBy})`}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
