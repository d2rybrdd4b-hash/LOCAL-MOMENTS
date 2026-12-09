import Link from "next/link";
import { BadgeCheck, CircleHelp, Mail } from "lucide-react";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { DashboardNav } from "@/components/dashboard-nav";
import { Avatar } from "@/components/media";

export const metadata = { title: { default: "Gastgeber-Bereich", template: "%s · Gastgeber-Bereich" }, robots: { index: false } };

const HOST_STATUS: Record<string, string> = {
  draft: "Profil unvollständig",
  submitted: "Profil in Prüfung",
  approved: "Geprüfter Gastgeber",
  changes_requested: "Änderungen erbeten",
  rejected: "Abgelehnt",
  suspended: "Gesperrt",
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser({ verified: true });
  const host = await getHostProfileForUser(user.id);
  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[230px_1fr] lg:py-8">
      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <div className="flex items-center gap-3">
          <Avatar name={host?.displayName ?? user.name} src={host?.avatarPath} size={52} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{host?.displayName ?? user.name}</p>
            <p className="flex items-center gap-1 text-sm text-muted">
              {host?.status === "approved" && <BadgeCheck className="size-4 text-forest" />}
              {host ? HOST_STATUS[host.status] : "Organisator:in von Treffen"}
            </p>
          </div>
        </div>
        <DashboardNav isHost={!!host} />
        {!host && (
          <Link href="/gastgeber-werden" className="hidden rounded-xl bg-sage p-4 text-sm lg:block">
            <strong className="block">Kostenpflichtige Erlebnisse anbieten?</strong>
            <span className="text-ink/80">Werde geprüfter Gastgeber →</span>
          </Link>
        )}
        <div className="hidden rounded-[var(--radius-card)] bg-cream p-4 lg:block">
          <CircleHelp className="size-5 text-forest" />
          <p className="mt-2 font-display text-lg leading-tight font-bold">Fragen zur Verwaltung?</p>
          <p className="text-sm text-muted">Wir helfen dir gern weiter.</p>
          <Link href="/kontakt?thema=gastgeber" className="btn btn-secondary btn-sm mt-3">
            <Mail className="size-4" /> Support kontaktieren
          </Link>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
