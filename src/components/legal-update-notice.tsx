import Link from "next/link";
import { FileText } from "lucide-react";
import { getCurrentUser, getHostProfileForUser } from "@/lib/auth";
import { pendingLegalForUser } from "@/lib/legal";
import { acceptLegalVersion } from "@/actions/legal";

/** Hinweis nach wesentlichen Änderungen an Rechtstexten – nur für angemeldete Nutzer, bis sie bestätigt haben. */
export async function LegalUpdateNotice() {
  const user = await getCurrentUser();
  if (!user) return null;
  const host = await getHostProfileForUser(user.id);
  const isHost = !!host && ["submitted", "approved", "changes_requested", "suspended"].includes(host.status);
  const pending = await pendingLegalForUser(user, isHost, host?.submittedAt ?? null);
  if (!pending.length) return null;
  return (
    <div className="border-b border-amber/30 bg-amber-bg" role="region" aria-label="Aktualisierte Rechtstexte">
      <div className="container-page space-y-2 py-3">
        {pending.map((p) => (
          <div key={p.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <FileText className="size-5 shrink-0 text-amber" />
            <p className="grow">
              <strong>Wir haben unsere {p.title} aktualisiert</strong> (Version {p.version}). Bitte lies die neue Fassung und bestätige sie.
            </p>
            <Link href={p.path} className="font-semibold underline">Ansehen</Link>
            <form action={acceptLegalVersion}>
              <input type="hidden" name="key" value={p.key} />
              <input type="hidden" name="version" value={p.version} />
              <button type="submit" className="btn-primary btn-sm">Gelesen & bestätigt</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
