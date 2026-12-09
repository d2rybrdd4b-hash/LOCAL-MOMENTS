import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/db/seed-demo";

export const metadata = { title: "Anmelden", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/konto" } = await searchParams;
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/konto";
  if (await getCurrentUser()) redirect(safe);
  return (
    <AuthShell title="Willkommen zurück" sub="Melde dich an, um deine Reservierungen, Treffen und Angebote zu verwalten.">
      <LoginForm next={safe} />
      <p className="mt-6 border-t border-line pt-4 text-center text-sm">
        Noch kein Konto? <Link href={`/registrieren?next=${encodeURIComponent(safe)}`} className="font-semibold text-forest underline">Kostenlos registrieren</Link>
      </p>
      <p className="mt-2 text-center text-[13px] text-muted">Für Reservierungen brauchst du kein Konto.</p>
      {process.env.NEXT_PUBLIC_SHOW_DEMO_HINTS === "true" && (
        <details className="mt-5 rounded-xl bg-sand-light p-3 text-[13px]">
          <summary className="cursor-pointer font-semibold">Testkonten (nur Entwicklung)</summary>
          <p className="mt-2">Passwort für alle: <code className="font-semibold">{DEMO_PASSWORD}</code></p>
          <ul className="mt-1 space-y-0.5">
            <li>Admin: {DEMO_ACCOUNTS.admin}</li>
            <li>Gastgeber: {DEMO_ACCOUNTS.hostStefanie}</li>
            <li>Gastgeber: {DEMO_ACCOUNTS.hostJohannes}</li>
            <li>Gastgeber in Prüfung: {DEMO_ACCOUNTS.hostPending}</li>
            <li>Teilnehmerin: {DEMO_ACCOUNTS.participant}</li>
            <li>Private Organisatorin: {DEMO_ACCOUNTS.organizer}</li>
          </ul>
        </details>
      )}
    </AuthShell>
  );
}
