import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Kostenloses Treffen organisieren", alternates: { canonical: "/treffen/neu" } };

export default async function Page() {
  const user = await getCurrentUser();
  const cta = !user ? `/registrieren?next=${encodeURIComponent("/dashboard/angebote/neu?typ=treffen")}` : !user.emailVerifiedAt ? "/konto?hinweis=verifizieren" : "/dashboard/angebote/neu?typ=treffen";
  return (
    <div className="container-page max-w-4xl py-10 lg:py-14">
      <p className="text-xs font-semibold tracking-[0.25em] text-muted uppercase">Gemeinsam erleben – kostenlos</p>
      <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Organisiere ein Treffen</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink/85">Spieleabend, Spaziergang, Volleyball am See, Familientreff: Lade Menschen aus der Region ein – ohne Eintritt, ohne Verkauf.</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="card p-5">
          <p className="text-lg font-bold">So funktioniert&apos;s</p>
          <ul className="mt-3 space-y-2 text-ink/85">
            {["Bestätigtes Konto (E-Mail)", "Treffen in 5 Schritten anlegen, Termin wählen", "Dein erstes Treffen prüfen wir kurz, danach geht’s direkt online", "Teilnehmende melden sich mit Konto an – du siehst nur Vorname und Anzahl"].map((x) => (
              <li key={x} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-good" /> {x}</li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <p className="text-lg font-bold">Nicht erlaubt</p>
          <ul className="mt-3 space-y-2 text-ink/85">
            {["Eintritt, Teilnahmegebühr oder Verkauf", "Private Wohnadressen als Treffpunkt", "Geführte Bergtouren, Klettern o. Ä. ohne Qualifikation – dafür gibt es geprüfte Gastgeber", "Dating- oder Werbeveranstaltungen"].map((x) => (
              <li key={x} className="flex gap-2"><X className="mt-1 size-4 shrink-0 text-danger" /> {x}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link href={cta} className="btn btn-primary">{!user ? "Konto erstellen & loslegen" : "Treffen erstellen"} <ArrowRight className="size-4" /></Link>
        <Link href="/richtlinien" className="text-forest underline">Community-Richtlinien lesen</Link>
      </div>
    </div>
  );
}
