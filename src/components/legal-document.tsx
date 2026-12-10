import { LegalPage } from "@/components/legal-page";
import { LegalText } from "@/components/legal-text";
import { getCurrentLegal, type LegalKey } from "@/lib/legal";
import { formatDate } from "@/lib/time";

/** Rechtstext-Seite: lädt immer die aktuell veröffentlichte Version (oder die Ausgangsfassung). */
export async function LegalDocument({ docKey }: { docKey: LegalKey }) {
  const d = await getCurrentLegal(docKey);
  const updated = d.publishedAt ? `Version ${d.version} · gültig seit ${formatDate(d.publishedAt, "Europe/Berlin")}` : "Version 1 · Entwurf Dezember 2026";
  return (
    <LegalPage title={d.title} updated={updated}>
      <LegalText body={d.body} />
    </LegalPage>
  );
}
