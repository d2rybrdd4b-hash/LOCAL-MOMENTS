import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { onboardingState } from "@/lib/host-onboarding";
import { OnboardingCard } from "@/components/host-steps";
import { DocumentList, DocumentUpload } from "@/components/host-documents";

export const metadata = { title: "Nachweise hochladen", robots: { index: false } };

export default async function Page() {
  const user = await requireUser({ verified: true });
  const st = await onboardingState(user);
  if (!st.host) redirect("/gastgeber-werden/profil");
  return (
    <div className="container-page max-w-3xl py-8 lg:py-12">
      <OnboardingCard step={3} current={3} done={st.done} title="Nachweise hochladen" sub="Wir prüfen Identität und Tätigkeit, bei riskanteren Aktivitäten auch Qualifikation und Versicherung.">
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-sage/60 p-3 text-sm">
          <Lock className="mt-0.5 size-4 shrink-0 text-forest" />
          Nachweise werden privat gespeichert und sind ausschließlich für die Administration zur Prüfung sichtbar. Sie werden nie öffentlich angezeigt.
        </p>
        <h3 className="mb-2 font-semibold">Benötigt</h3>
        <ul className="mb-5 list-disc space-y-1 pl-5 text-sm text-ink/85">
          <li><strong>Identitätsnachweis</strong> (z. B. Personalausweis – nicht benötigte Daten wie die Zugangsnummer darfst du schwärzen)</li>
          <li><strong>Nachweis der Tätigkeit</strong>: Gewerbeanmeldung, Bescheinigung über freiberufliche Tätigkeit oder Vereinsregisterauszug</li>
          <li>Optional bzw. je nach Angebot: Qualifikationen, Genehmigungen, Haftpflichtversicherung</li>
        </ul>
        <DocumentList docs={st.docs} />
        <div className="mt-5">
          <DocumentUpload />
        </div>
        <div className="mt-6 flex items-center justify-between border-t border-line pt-5">
          <Link href="/gastgeber-werden/profil" className="btn btn-ghost">Zurück</Link>
          {st.done[2] ? (
            <Link href="/gastgeber-werden/pruefung" className="btn btn-primary">
              Weiter zu: Prüfung <ArrowRight className="size-4" />
            </Link>
          ) : (
            <span className="text-sm text-muted">Lade Identitäts- und Tätigkeitsnachweis hoch, um fortzufahren.</span>
          )}
        </div>
      </OnboardingCard>
    </div>
  );
}
