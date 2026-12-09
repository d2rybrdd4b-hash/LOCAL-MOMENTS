import { LegalPage } from "@/components/legal-page";
import { brand } from "@/config/brand";

export const metadata = { title: "Impressum", alternates: { canonical: "/impressum" } };

export default function Page() {
  const o = brand.operator;
  return (
    <LegalPage title="Impressum" updated="Entwurf Dezember 2026">
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>{o.name}<br />{o.street}<br />{o.city}</p>
      <h2>Kontakt</h2>
      <p>E-Mail: {o.email}<br />Telefon: {o.phone}</p>
      <h2>Umsatzsteuer</h2>
      <p>{o.vatId}</p>
      <h2>Verantwortlich für den Inhalt</h2>
      <p>{o.responsible}</p>
      <h2>Rolle der Plattform</h2>
      <p>
        {brand.name} ist eine Plattform zur Vermittlung von Reservierungen. Vertragspartner für Erlebnisse sind ausschließlich die jeweiligen Gastgeber. Über die
        Plattform werden keine Zahlungen abgewickelt.
      </p>
      <h2>Verbraucherstreitbeilegung</h2>
      <p>[Angabe, ob Bereitschaft oder Verpflichtung zur Teilnahme an einem Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle besteht – rechtlich prüfen.]</p>
      <h2>Bildnachweise</h2>
      <p>Mit „Beispielbild“ markierte Fotos sind Platzhalter (teilweise KI-generiert) und werden vor dem Livebetrieb durch eigene, rechtlich geklärte Fotos ersetzt.</p>
    </LegalPage>
  );
}
