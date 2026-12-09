import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Clock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { onboardingState } from "@/lib/host-onboarding";
import { OnboardingCard } from "@/components/host-steps";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { DOC_LABEL } from "@/components/host-documents";
import { submitHostProfile } from "@/actions/host";

export const metadata = { title: "Zur Prüfung einreichen", robots: { index: false } };

export default async function Page() {
  const user = await requireUser({ verified: true });
  const st = await onboardingState(user);
  const host = st.host;
  if (!host) redirect("/gastgeber-werden/profil");
  const submitted = host.status === "submitted";
  return (
    <div className="container-page max-w-3xl py-8 lg:py-12">
      <OnboardingCard step={4} current={4} done={st.done} title="Prüfung & Freigabe" sub="Prüfe deine Angaben und reiche dein Profil ein.">
        {submitted ? (
          <div className="rounded-xl bg-sage/60 p-5">
            <p className="flex items-center gap-2 text-lg font-semibold"><Clock className="size-5 text-forest" /> Eingereicht – wir prüfen deine Angaben.</p>
            <p className="mt-2 text-ink/85">Du erhältst eine E-Mail, sobald dein Profil freigegeben ist oder wir Rückfragen haben. Bis dahin kannst du Erlebnisse als Entwurf vorbereiten; veröffentlicht werden sie erst nach der Freigabe.</p>
            <Link href="/dashboard" className="btn btn-primary mt-4">Zum Gastgeber-Bereich <ArrowRight className="size-4" /></Link>
          </div>
        ) : host.status === "approved" ? (
          <p className="flex items-center gap-2 text-lg font-semibold text-good"><BadgeCheck className="size-5" /> Dein Profil ist bereits freigegeben.</p>
        ) : (
          <>
            {host.status === "changes_requested" && host.reviewNote && <p className="mb-4 rounded-xl bg-amber-bg p-3 text-sm text-amber">Rückmeldung der Prüfung: {host.reviewNote}</p>}
            <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-line bg-paper p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Name</dt><dd className="font-medium">{host.displayName}</dd></div>
              <div><dt className="text-muted">Beschreibung</dt><dd className="font-medium">{host.tagline}</dd></div>
              <div><dt className="text-muted">Tätigkeit</dt><dd className="font-medium capitalize">{host.businessType}</dd></div>
              <div><dt className="text-muted">Nachweise</dt><dd className="font-medium">{st.docs.map((d) => DOC_LABEL[d.type]).join(", ") || "–"}</dd></div>
            </dl>
            <p className="mt-2 text-sm"><Link href="/gastgeber-werden/profil" className="text-forest underline">Profil bearbeiten</Link> · <Link href="/gastgeber-werden/nachweise" className="text-forest underline">Nachweise bearbeiten</Link></p>
            <ActionForm action={submitHostProfile} className="mt-6 space-y-3">
              <FieldError name="docs" />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="truth" className="mt-1 accent-forest" />
                <span>Meine Angaben sind wahrheitsgemäß. Änderungen (z. B. abgelaufene Versicherung) teile ich unverzüglich mit.</span>
              </label>
              <FieldError name="truth" />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="terms" className="mt-1 accent-forest" />
                <span>
                  Ich akzeptiere die <Link href="/gastgeberbedingungen" target="_blank" className="underline">Gastgeberbedingungen</Link> und weiß, dass ich meine Angebote in eigenem Namen und auf eigene Verantwortung durchführe.
                </span>
              </label>
              <FieldError name="terms" />
              <div className="flex justify-end border-t border-line pt-5">
                <SubmitButton>Zur Prüfung einreichen</SubmitButton>
              </div>
            </ActionForm>
          </>
        )}
      </OnboardingCard>
    </div>
  );
}
