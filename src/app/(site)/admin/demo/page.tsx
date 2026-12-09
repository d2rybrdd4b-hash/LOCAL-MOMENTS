import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { offers, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { removeDemoData } from "@/actions/admin";

export const metadata = { title: "Demo-Daten" };

export default async function Page() {
  await requireAdmin();
  const [o] = await db.select({ n: sql<number>`count(*)::int` }).from(offers).where(eq(offers.isDemo, true));
  const [u] = await db.select({ n: sql<number>`count(*)::int` }).from(users).where(eq(users.isDemo, true));
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">Demo-Daten</h1>
      <p>Aktuell vorhanden: <strong>{Number(o.n)} Demo-Angebote</strong> und <strong>{Number(u.n)} Demo-Konten</strong> (inkl. Gastgeber, Reservierungen, Partner).</p>
      <p className="text-muted">Vor dem Livegang müssen alle Demo-Daten entfernt werden. Echte Daten bleiben unberührt. Angebote, die mit Demo-Konten angelegt wurden, werden ebenfalls gelöscht. Die Beispielbilder unter <code>public/demo</code> bitte zusätzlich durch eigene Fotos ersetzen oder löschen.</p>
      {Number(o.n) + Number(u.n) > 0 ? (
        <ActionForm action={removeDemoData} className="card space-y-3 p-5">
          <label className="label" htmlFor="confirm">Zur Bestätigung „DEMO ENTFERNEN“ eingeben</label>
          <input id="confirm" name="confirm" className="field" autoComplete="off" />
          <FieldError name="confirm" />
          <SubmitButton className="btn btn-danger">Alle Demo-Daten endgültig entfernen</SubmitButton>
          <p className="text-xs text-muted">Bist du selbst mit einem Demo-Konto angemeldet, wirst du danach abgemeldet.</p>
        </ActionForm>
      ) : (
        <p className="rounded-xl bg-good-bg p-3 text-good">Es sind keine Demo-Daten vorhanden.</p>
      )}
    </div>
  );
}
