import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Protokoll" };

export default async function Page() {
  await requireAdmin();
  const list = await db.select({ l: auditLogs, actor: users.name }).from(auditLogs).leftJoin(users, eq(auditLogs.actorUserId, users.id)).orderBy(desc(auditLogs.createdAt)).limit(300);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Protokoll</h1>
      <p className="text-muted">Sicherheitsrelevante Aktionen: Freigaben, Sperrungen, Absagen, Datenexporte, Abrufe von Nachweisen. Die letzten 300 Einträge.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-cream text-left text-muted"><tr><th className="px-4 py-2">Zeit</th><th>Wer</th><th>Aktion</th><th>Objekt</th><th>Details</th></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map(({ l, actor }) => (
              <tr key={l.id}>
                <td className="px-4 py-2 whitespace-nowrap">{formatDateTime(l.createdAt, "Europe/Berlin")}</td>
                <td>{actor ?? (l.actorUserId ? "gelöscht" : "System")}</td>
                <td className="font-mono text-xs">{l.action}</td>
                <td className="font-mono text-xs">{l.targetType}{l.targetId ? ` ${l.targetId.slice(0, 8)}` : ""}</td>
                <td className="max-w-xs truncate font-mono text-xs text-muted" title={l.details ? JSON.stringify(l.details) : ""}>{l.details ? JSON.stringify(l.details) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
