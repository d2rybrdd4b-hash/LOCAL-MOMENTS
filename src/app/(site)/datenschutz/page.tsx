import { LegalPage } from "@/components/legal-page";
import { brand } from "@/config/brand";

export const metadata = { title: "Datenschutz", alternates: { canonical: "/datenschutz" } };

export default function Page() {
  const o = brand.operator;
  return (
    <LegalPage title="Datenschutzerklärung" updated="Entwurf Dezember 2026">
      <h2>1. Verantwortlicher</h2>
      <p>{o.name}, {o.street}, {o.city}, {o.email}</p>
      <h2>2. Grundsätze</h2>
      <p>
        Wir erheben so wenige Daten wie möglich. Es gibt keine Werbe- oder Analyse-Tracker, keine Werbe-Cookies und keine Weitergabe an Werbenetzwerke. Für die
        Anmeldung wird ein technisch notwendiges Sitzungs-Cookie verwendet; die Spracheinstellung wird in einem Cookie gespeichert.
      </p>
      <h2>3. Reservierungen</h2>
      <p>
        Für eine Reservierung verarbeiten wir Name, E-Mail-Adresse, ggf. Telefonnummer, Anzahl der Personen und eine optionale Nachricht (Art. 6 Abs. 1 lit. b
        DSGVO). Diese Daten erhält der jeweilige Gastgeber zur Durchführung des Termins. Gastgeber sind verpflichtet, die Daten nur dafür zu nutzen.
      </p>
      <h2>4. Kundenkonto</h2>
      <p>Für ein Konto speichern wir Name, E-Mail-Adresse und ein gehashtes Passwort. Du kannst deine Daten jederzeit im Konto exportieren und dein Konto löschen.</p>
      <h2>5. Gastgeber-Nachweise</h2>
      <p>
        Nachweise (z. B. Ausweis, Gewerbeanmeldung) werden in einem nicht öffentlichen Speicher abgelegt und nur von der Administration zur Prüfung eingesehen.
        Jeder Abruf wird protokolliert. [Löschfristen festlegen, z. B. Löschung 6 Monate nach Beendigung der Gastgebertätigkeit.]
      </p>
      <h2>6. E-Mail-Versand</h2>
      <p>Transaktionale E-Mails (Bestätigungen, Absagen, Erinnerungen) werden über [Name des E-Mail-Dienstleisters, Sitz, AV-Vertrag] versendet.</p>
      <h2>7. Newsletter</h2>
      <p>Den Newsletter erhältst du nur nach ausdrücklicher Einwilligung mit Bestätigungslink (Double-Opt-in, Art. 6 Abs. 1 lit. a DSGVO). Abmeldung jederzeit.</p>
      <h2>8. Statistik</h2>
      <p>Wir zählen Seitenaufrufe über Partnerlinks und die Herkunft (z. B. „direkt“) nur als Tagessumme ohne IP-Adresse, Cookie oder Geräte-Kennung.</p>
      <h2>9. Standort</h2>
      <p>Die Umkreissuche nutzt deinen Standort nur nach deiner Zustimmung im Browser und nur für die aktuelle Suche. Er wird nicht gespeichert.</p>
      <h2>10. Hosting</h2>
      <p>[Hosting-Anbieter, Serverstandort, Auftragsverarbeitungsvertrag]</p>
      <h2>11. Speicherdauer</h2>
      <p>[Fristen festlegen: z. B. Reservierungsdaten 12 Monate nach dem Termin, Protokolle 12 Monate, Rate-Limit-Daten 24 Stunden.]</p>
      <h2>12. Deine Rechte</h2>
      <p>Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch und Beschwerde bei einer Aufsichtsbehörde (z. B. BayLDA).</p>
    </LegalPage>
  );
}
