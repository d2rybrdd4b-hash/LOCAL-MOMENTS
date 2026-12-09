import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { hostProfiles, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/time";
import { HOST_STATUS, StatusBadge } from "@/components/dashboard-ui";

export const metadata = { title: "Gastgeber" };
const FILTERS = ["submitted", "approved", "changes_requested", "draft", "rejected", "suspended"];

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = FILTERS.includes(sp.status ?? "") ? sp.status! : "submitted";
  const list = await db
    .select({ h: hostProfiles, email: users.email, docs: sql<number>`(select count(*) from host_documents d where d.host_id = ${hostProfiles.id})::int` })
    .from(hostProfiles)
    .innerJoin(users, eq(hostProfiles.userId, users.id))
    .where(eq(hostProfiles.status, status as "submitted"))
    .orderBy(desc(hostProfiles.submittedAt), desc(hostProfiles.updatedAt));
  return (
    <div>
      <h1 className="text-3xl font-bold">Gastgeber prüfen</h1>
      <div className="mt-4 mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f} href={`/admin/gastgeber?status=${f}`} className="chip" data-active={f === status || undefined}>{HOST_STATUS[f][0]}</Link>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="card p-5 text-muted">Keine Gastgeber mit diesem Status.</p>
      ) : (
        <ul className="card divide-y divide-line">
          {list.map(({ h, email, docs }) => (
            <li key={h.id}>
              <Link href={`/admin/gastgeber/${h.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-cream/60">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{h.displayName} {h.isDemo && <span className="rounded bg-ink/70 px-1 text-[10px] text-white">DEMO</span>}</span>
                  <span className="block text-sm text-muted">{h.tagline} · {email}</span>
                </span>
                <span className="text-sm text-muted">{docs} Nachweise</span>
                <span className="text-sm text-muted">{h.submittedAt ? `eingereicht ${formatDate(h.submittedAt, "Europe/Berlin")}` : "nicht eingereicht"}</span>
                <StatusBadge status={h.status} map={HOST_STATUS} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
