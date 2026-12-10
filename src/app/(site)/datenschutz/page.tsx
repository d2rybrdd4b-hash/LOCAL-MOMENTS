import { LegalDocument } from "@/components/legal-document";

export const metadata = { title: "Datenschutz", alternates: { canonical: "/datenschutz" } };
// Text kommt aus der Datenbank (Verwaltung → Rechtstexte), daher bei jedem Aufruf aktuell.
export const dynamic = "force-dynamic";

export default function Page() {
  return <LegalDocument docKey="datenschutz" />;
}
