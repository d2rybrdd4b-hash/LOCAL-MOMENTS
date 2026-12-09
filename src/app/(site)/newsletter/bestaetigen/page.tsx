import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { consents } from "@/db/schema";
import { sha256 } from "@/lib/crypto";
import { AuthShell } from "@/components/auth-shell";

export const metadata = { title: "Newsletter", robots: { index: false } };

/** Double-Opt-in: Erst dieser Klick macht die Einwilligung wirksam. Mit aktion=abmelden wird sie widerrufen. */
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; aktion?: string }> }) {
  const sp = await searchParams;
  const token = (sp.token ?? "").slice(0, 200);
  let state: "ok" | "off" | "invalid" = "invalid";
  if (token) {
    const now = new Date();
    if (sp.aktion === "abmelden") {
      const r = await db.update(consents).set({ status: "withdrawn", withdrawnAt: now }).where(eq(consents.tokenHash, sha256(token))).returning({ id: consents.id });
      if (r.length) state = "off";
    } else {
      const r = await db.update(consents).set({ status: "granted", grantedAt: now }).where(and(eq(consents.tokenHash, sha256(token)), eq(consents.status, "pending"))).returning({ id: consents.id });
      if (r.length) state = "ok";
    }
  }
  return (
    <AuthShell title={state === "ok" ? "Anmeldung bestätigt" : state === "off" ? "Abgemeldet" : "Link ungültig"}>
      <p className="text-ink/85">
        {state === "ok" && "Danke! Du erhältst ab jetzt unseren Newsletter mit Erlebnissen aus dem Allgäu. Abmelden kannst du dich jederzeit über den Link in jeder Ausgabe."}
        {state === "off" && "Du erhältst keinen Newsletter mehr. Deine Einwilligung ist widerrufen."}
        {state === "invalid" && "Dieser Link ist ungültig oder wurde bereits verwendet."}
      </p>
      <Link href="/" className="btn btn-primary mt-6 w-full">Zur Startseite</Link>
    </AuthShell>
  );
}
