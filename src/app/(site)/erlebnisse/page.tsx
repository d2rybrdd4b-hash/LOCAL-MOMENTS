import type { Metadata } from "next";
import { Explore } from "@/components/explore";
import { getDict } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Erlebnisse entdecken",
  description: "Was kann man heute im Allgäu machen? Geführte Wanderungen, Workshops, Genuss und kostenlose Treffen – nach Ort, Datum und Kategorie filtern.",
  alternates: { canonical: "/erlebnisse" },
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await getDict();
  return (
    <Explore
      searchParams={await searchParams}
      base="/erlebnisse"
      title={locale === "en" ? "Discover experiences" : "Erlebnisse entdecken"}
      intro={
        locale === "en"
          ? "Guided hikes, food & wine, creative workshops and free meetups – find a date and reserve your spot."
          : "Geführte Wanderungen, Genuss-Erlebnisse, kreative Workshops und kostenlose Treffen – Termin finden und Platz reservieren."
      }
    />
  );
}
