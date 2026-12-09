import { desc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/time";
import { updateUser } from "@/actions/admin";

export const metadata = { title: "Benutzer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; fehler?: string }> }) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const list = await db.select().from(users).where(q ? or(ilike(users.email, `%${q}%`), ilike(users.name, `%${q}%`)) : undefined).orderBy(desc(users.createdAt)).limit(100);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Benutzer</h1>
      {sp.fehler === "selbst" && <p className="rounded-xl bg-danger-bg p-3 text-sm text-danger">Das eigene Konto kann hier nicht geändert werden.</p>}
      <form className="flex gap-2"><input name="q" defaultValue={q} className="field max-w-sm" placeholder="Name oder E-Mail" /><button className="btn btn-secondary">Suchen</button></form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-cream text-left text-muted"><tr><th className="px-4 py-2">Name</th><th>E-Mail</th><th>Seit</th><th>Rolle / Status</th></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2 font-medium">{u.name} {u.isDemo && <span className="rounded bg-ink/70 px-1 text-[10px] text-white">DEMO</span>}</td>
                <td>{u.email} {!u.emailVerifiedAt && <span className="text-xs text-amber">(unbestätigt)</span>}</td>
                <td>{formatDate(u.createdAt, "Europe/Berlin")}</td>
                <td className="py-2">
                  {u.id === me.id ? (
                    <span className="text-muted">{u.role} (du)</span>
                  ) : u.status === "deleted" ? (
                    <span className="text-muted">gelöscht</span>
                  ) : (
                    <form action={updateUser} className="flex gap-2">
                      <input type="hidden" name="id" value={u.id} />
                      <select name="role" defaultValue={u.role} className="field py-1 text-sm"><option value="member">Mitglied</option><option value="moderator">Moderation</option><option value="admin">Admin</option></select>
                      <select name="status" defaultValue={u.status} className="field py-1 text-sm"><option value="active">aktiv</option><option value="suspended">gesperrt</option></select>
                      <button className="btn btn-ghost btn-sm">Speichern</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
