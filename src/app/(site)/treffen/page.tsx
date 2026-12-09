import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Explore } from "@/components/explore";
import { getDict } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Gemeinsam treffen – kostenlose Treffen",
  description: "Kostenlose Gemeinschaftstreffen im Allgäu: gemeinsam wandern, spielen, Sport treiben und neue Leute kennenlernen.",
  alternates: { canonical: "/treffen" },
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await getDict();
  return (
    <>
      <Explore
        searchParams={await searchParams}
        base="/treffen"
        fixed={{ typ: "treffen" }}
        title={locale === "en" ? "Meet up – for free" : "Gemeinsam treffen"}
        intro={
          locale === "en"
            ? "Free meetups organised by people from the region. No feed, no followers – just get together."
            : "Kostenlose Treffen von Menschen aus der Region. Kein Feed, keine Follower – einfach zusammenkommen."
        }
      />
      <div className="container-page mt-10">
        <div className="card flex flex-col items-start gap-3 bg-sage/60 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-2xl font-bold">{locale === "en" ? "Start your own meetup" : "Starte dein eigenes Treffen"}</p>
            <p className="text-muted">
              {locale === "en"
                ? "“Who fancies a mountain bike ride on Sunday?” – free, public meeting point, verified account."
                : "„Wer hat am Sonntag Lust auf eine Mountainbike-Runde?“ – kostenlos, öffentlicher Treffpunkt, verifiziertes Konto."}
            </p>
          </div>
          <Link href="/treffen/neu" className="btn-primary shrink-0">
            <Plus className="size-5" /> {locale === "en" ? "Create meetup" : "Treffen erstellen"}
          </Link>
        </div>
      </div>
    </>
  );
}
