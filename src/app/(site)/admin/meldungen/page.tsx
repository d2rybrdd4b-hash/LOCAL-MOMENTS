import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { offers, questions, reports, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/time";
import { handleReport, toggleQuestion } from "@/actions/admin";

export const metadata = { title: "Meldungen" };
const TZ = "Europe/Berlin";
const STATUS: Record<string, string> = { open: "Offen", in_review: "In Bearbeitung", resolved: "Erledigt", dismissed: "Verworfen" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = Object.keys(STATUS).includes(sp.status ?? "") ? sp.status! : "open";
  const list = await db.select().from(reports).where(eq(reports.status, status as "open")).orderBy(desc(reports.createdAt)).limit(200);
  const qs = await db.select({ q: questions, offer: offers, user: users.name }).from(questions).innerJoin(offers, eq(questions.offerId, offers.id)).innerJoin(users, eq(questions.userId, users.id)).orderBy(desc(questions.createdAt)).limit(30);
  const target = async (r: (typeof list)[number]) => {
    if (r.targetType === "offer" && r.targetId && /^[0-9a-f-]{36}$/.test(r.targetId)) {
      const [o] = await db.select({ slug: offers.slug, title: offers.title }).from(offers).where(eq(offers.id, r.targetId));
      return o ? <Link href={`/admin/angebote/${r.targetId}`} className="underline">{o.title}</Link> : "gelöschtes Angebot";
    }
    if (r.targetType === "host" && r.targetId) return <Link href={`/admin/gastgeber/${r.targetId}`} className="underline">Gastgeberprofil</Link>;
    return r.targetType;
  };
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Meldungen</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(STATUS).map(([k, l]) => <Link key={k} href={`/admin/meldungen?status=${k}`} className="chip" data-active={k === status || undefined}>{l}</Link>)}
        </div>
      </div>
      {list.length === 0 ? (
        <p className="card p-5 text-muted">Keine Meldungen.</p>
      ) : (
        <ul className="space-y-3">
          {await Promise.all(
            list.map(async (r) => (
              <li key={r.id} className="card p-4">
                <p className="text-sm text-muted">{formatDateTime(r.createdAt, TZ)} · {r.reason} · Betrifft: {await target(r)}</p>
                <p className="mt-2 whitespace-pre-line">{r.message}</p>
                {r.reporterEmail && <p className="mt-1 text-sm text-muted">Rückmeldung an: {r.reporterEmail}</p>}
                <form action={handleReport} className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input name="note" className="field max-w-md py-1.5 text-sm" placeholder="Notiz zur Bearbeitung" defaultValue={r.resolutionNote ?? ""} />
                  <button name="status" value="in_review" className="btn btn-ghost btn-sm">In Bearbeitung</button>
                  <button name="status" value="resolved" className="btn btn-secondary btn-sm">Erledigt</button>
                  <button name="status" value="dismissed" className="btn btn-ghost btn-sm">Verwerfen</button>
                </form>
              </li>
            )),
          )}
        </ul>
      )}
      <section>
        <h2 className="mb-3 text-2xl font-bold">Neueste Fragen zu Angeboten</h2>
        <ul className="card divide-y divide-line">
          {qs.map(({ q, offer, user }) => (
            <li key={q.id} className="flex flex-wrap items-start gap-3 p-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="text-muted">{offer.title} · {user.split(" ")[0]} · {formatDateTime(q.createdAt, TZ)}</span>
                <span className={`block ${q.hidden ? "line-through opacity-60" : ""}`}>{q.body}</span>
              </span>
              <form action={toggleQuestion}>
                <input type="hidden" name="id" value={q.id} />
                <button className="btn btn-ghost btn-sm">{q.hidden ? "Wieder anzeigen" : "Ausblenden"}</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
