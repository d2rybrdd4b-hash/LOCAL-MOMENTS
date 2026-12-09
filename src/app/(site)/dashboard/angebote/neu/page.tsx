import Link from "next/link";
import { redirect } from "next/navigation";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/queries";
import { StepBasics, WizardSteps } from "@/components/offer-wizard";

export const metadata = { title: "Neues Angebot" };

export default async function Page({ searchParams }: { searchParams: Promise<{ typ?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser({ verified: true });
  const type = sp.typ === "treffen" ? "meetup" : "experience";
  if (type === "experience") {
    const host = await getHostProfileForUser(user.id);
    if (!host || ["rejected", "suspended"].includes(host.status)) redirect("/gastgeber-werden");
  }
  const cats = await getCategories();
  return (
    <div className="space-y-5">
      <div>
        <Link href="/dashboard/angebote" className="text-sm text-muted hover:underline">← Meine Angebote</Link>
        <h1 className="mt-1 text-3xl font-bold">{type === "meetup" ? "Kostenloses Treffen erstellen" : "Neues Erlebnis erstellen"}</h1>
        <p className="text-muted">{type === "meetup" ? "Gemeinsam erleben – kostenlos und ohne kommerzielle Absicht." : "Besondere Erlebnisse – die Bezahlung erfolgt direkt bei dir."}</p>
      </div>
      <WizardSteps step={1} maxReached={1} />
      <section className="card p-5 sm:p-7">
        <h2 className="mb-4 text-2xl font-bold">1. Grundlagen</h2>
        <StepBasics offer={null} type={type} categories={cats} />
      </section>
    </div>
  );
}
