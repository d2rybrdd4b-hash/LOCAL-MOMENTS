import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { mailConfigured } from "@/lib/mail";
import { formatDateTime } from "@/lib/time";
import { retryMails } from "@/actions/admin";

export const metadata = { title: "E-Mail-Versand" };
const ST: Record<string, [string, string]> = {
  queued: ["Wartend", "bg-amber-bg text-amber"],
  sent: ["Versendet", "bg-good-bg text-good"],
  failed: ["Fehlgeschlagen", "bg-danger-bg text-danger"],
  logged_only: ["Nur protokolliert", "bg-sand-light text-ink/70"],
};

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const st = Object.keys(ST).includes(sp.status ?? "") ? sp.status : undefined;
  const list = await db.select().from(notifications).where(st ? eq(notifications.status, st as "sent") : undefined).orderBy(desc(notifications.createdAt)).limit(150);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">E-Mail-Versand</h1>
        <form action={retryMails}><button className="btn btn-secondary btn-sm">Fehlgeschlagene erneut senden</button></form>
      </div>
      <p className={`rounded-xl p-3 text-sm ${mailConfigured() ? "bg-good-bg text-good" : "bg-amber-bg text-amber"}`}>
        {mailConfigured() ? "SMTP ist konfiguriert. E-Mails werden zugestellt." : "SMTP ist NICHT konfiguriert: E-Mails werden nur hier protokolliert und nicht zugestellt."}
      </p>
      <div className="flex flex-wrap gap-2">{Object.entries(ST).map(([k, [l]]) => <a key={k} href={`/admin/emails?status=${k}`} className="chip" data-active={k === st || undefined}>{l}</a>)}</div>
      <ul className="card divide-y divide-line text-sm">
        {list.map((n) => (
          <li key={n.id} className="p-3">
            <details>
              <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ST[n.status][1]}`}>{ST[n.status][0]}</span>
                <span className="font-medium">{n.subject}</span>
                <span className="text-muted">an {n.toEmail} · {formatDateTime(n.createdAt, "Europe/Berlin")}</span>
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-cream p-3 text-xs whitespace-pre-wrap">{n.bodyText}</pre>
              {n.lastError && <p className="mt-1 text-xs text-danger">Fehler: {n.lastError}</p>}
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
