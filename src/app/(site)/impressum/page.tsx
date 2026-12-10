import { LegalDocument } from "@/components/legal-document";

export const metadata = { title: "Impressum", alternates: { canonical: "/impressum" } };
// Text kommt aus der Datenbank (Verwaltung → Rechtstexte), daher bei jedem Aufruf aktuell.
export const dynamic = "force-dynamic";

export default function Page() {
  return <LegalDocument docKey="impressum" />;
}
