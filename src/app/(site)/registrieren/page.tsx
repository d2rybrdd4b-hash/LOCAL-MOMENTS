import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Registrieren", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/konto" } = await searchParams;
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/konto";
  if (await getCurrentUser()) redirect(safe);
  return (
    <AuthShell title="Konto erstellen" sub="Kostenlos – für Teilnehmende, private Organisatoren und Gastgeber.">
      <RegisterForm next={safe} />
      <p className="mt-6 border-t border-line pt-4 text-center text-sm">
        Schon registriert? <Link href={`/anmelden?next=${encodeURIComponent(safe)}`} className="font-semibold text-forest underline">Anmelden</Link>
      </p>
    </AuthShell>
  );
}
