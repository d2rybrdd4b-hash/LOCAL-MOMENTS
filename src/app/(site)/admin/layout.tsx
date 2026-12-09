import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { hostProfiles, offers, reports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";

export const metadata = { title: { default: "Verwaltung", template: "%s · Verwaltung" }, robots: { index: false } };

async function n(q: Promise<{ n: number }[]>) {
  return Number((await q)[0]?.n ?? 0);
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const c = sql<number>`count(*)::int`;
  const [hosts, offersN, reportsN] = await Promise.all([
    n(db.select({ n: c }).from(hostProfiles).where(eq(hostProfiles.status, "submitted"))),
    n(db.select({ n: c }).from(offers).where(eq(offers.status, "pending_review"))),
    n(db.select({ n: c }).from(reports).where(eq(reports.status, "open"))),
  ]);
  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[230px_1fr] lg:py-8">
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">Verwaltung</p>
          <p className="font-semibold">{user.name}</p>
          <p className="text-sm text-muted">{user.role === "admin" ? "Administrator" : "Moderation"}</p>
        </div>
        <AdminNav isAdmin={user.role === "admin"} counts={{ hosts, offers: offersN, reports: reportsN }} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
