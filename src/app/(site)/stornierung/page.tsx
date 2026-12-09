import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Stornierung", alternates: { canonical: "/stornierung" } };

export default function Page() {
  return (
    <LegalPage title="Stornierung & Absagen" updated="Entwurf Dezember 2026">
      <h2>Du möchtest stornieren</h2>
      <p>Nutze den Link „Reservierung verwalten“ aus deiner Bestätigungs-E-Mail oder storniere in deinem Konto. Der Platz wird sofort wieder frei.</p>
      <p>Ob und welche Kosten bei kurzfristiger Stornierung anfallen, regelt der Gastgeber in seinen Stornobedingungen (beim Angebot angegeben).</p>
      <h2>Der Gastgeber sagt ab</h2>
      <p>Du erhältst eine E-Mail mit Begründung. Da über die Plattform nichts bezahlt wurde, ist keine Erstattung über uns nötig.</p>
      <h2>Mindestteilnehmerzahl nicht erreicht</h2>
      <p>Der Termin wird zur angegebenen Entscheidungsfrist automatisch abgesagt; alle Teilnehmenden werden informiert.</p>
      <h2>Wetter</h2>
      <p>Bei wetterabhängigen Terminen entscheidet der Gastgeber nach seiner beim Angebot genannten Regelung und informiert dich rechtzeitig.</p>
    </LegalPage>
  );
}
