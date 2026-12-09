import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { offers, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { OFFER_STATUS, StatusBadge } from "@/components/dashboard-ui";

export const metadata = { title: "Angebote" };
const FILTERS = ["pending_review", "published", "changes_requested", "draft", "suspended", "rejected", "archived"];

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = FILTERS.includes(sp.status ?? "") ? sp.status! : "pending_review";
  const list = await db.select({ o: offers, owner: users.name }).from(offers).innerJoin(users, eq(offers.ownerUserId, users.id)).where(eq(offers.status, status as "draft")).orderBy(desc(offers.updatedAt)).limit(200);
  return (
    <div>
      <h1 className="text-3xl font-bold">Angebote prüfen</h1>
      <div className="mt-4 mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={`/admin/angebote?status=${f}`} className="chip" data-active={f === status || undefined}>{OFFER_STATUS[f][0]}</Link>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="card p-5 text-muted">Keine Angebote mit diesem Status.</p>
      ) : (
        <ul className="card divide-y divide-line">
          {list.map(({ o, owner }) => (
            <li key={o.id}>
              <Link href={`/admin/angebote/${o.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-cream/60">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{o.title} {o.isDemo && <span className="rounded bg-ink/70 px-1 text-[10px] text-white">DEMO</span>}</span>
                  <span className="block text-sm text-muted">{o.type === "meetup" ? "Kostenloses Treffen" : `Erlebnis · ${formatMoney(o.priceCents, o.currency)}`} · {owner}</span>
                </span>
                <StatusBadge status={o.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
