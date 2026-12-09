import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { onboardingState } from "@/lib/host-onboarding";
import { getPlaces } from "@/lib/queries";
import { HostProfileForm } from "@/components/host-profile-form";
import { DocumentList, DocumentUpload } from "@/components/host-documents";

export const metadata = { title: "Profil & Nachweise" };

export default async function Page() {
  const user = await requireUser({ verified: true });
  const st = await onboardingState(user);
  if (!st.host) redirect("/gastgeber-werden");
  const places = await getPlaces();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Profil & Nachweise</h1>
        {st.host.status === "approved" && (
          <Link href={`/gastgeber/${st.host.slug}`} className="btn btn-secondary btn-sm" target="_blank"><ExternalLink className="size-4" /> Öffentliches Profil</Link>
        )}
      </div>
      {st.host.verifiedScope && (
        <p className="rounded-xl bg-good-bg p-3 text-sm text-good">Öffentlich angezeigter Prüfumfang: {st.host.verifiedScope}</p>
      )}
      <section className="card p-5 sm:p-7">
        <h2 className="mb-4 text-2xl font-bold">Öffentliches Profil</h2>
        <HostProfileForm host={st.host} places={places} stay submitLabel="Profil speichern" />
      </section>
      <section className="card p-5 sm:p-7">
        <h2 className="text-2xl font-bold">Nachweise</h2>
        <p className="mb-4 text-muted">Privat gespeichert, nur für die Administration sichtbar. Bitte halte z. B. Versicherungsnachweise aktuell.</p>
        <DocumentList docs={st.docs} />
        <div className="mt-4"><DocumentUpload /></div>
      </section>
    </div>
  );
}
