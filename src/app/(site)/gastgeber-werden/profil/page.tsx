import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { onboardingState } from "@/lib/host-onboarding";
import { getPlaces } from "@/lib/queries";
import { OnboardingCard } from "@/components/host-steps";
import { HostProfileForm } from "@/components/host-profile-form";

export const metadata = { title: "Gastgeberprofil anlegen", robots: { index: false } };

export default async function Page() {
  const user = await requireUser({ verified: true });
  const st = await onboardingState(user);
  if (st.host && ["submitted", "approved"].includes(st.host.status)) redirect("/dashboard/profil");
  const places = await getPlaces();
  return (
    <div className="container-page max-w-3xl py-8 lg:py-12">
      <OnboardingCard step={2} current={2} done={st.done} title="Profil ausfüllen" sub="Dein öffentliches Profil – so lernen dich Gäste kennen.">
        <HostProfileForm host={st.host} places={places} />
      </OnboardingCard>
    </div>
  );
}
