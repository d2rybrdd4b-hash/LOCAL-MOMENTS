import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Gastgeberbedingungen", alternates: { canonical: "/gastgeberbedingungen" } };

export default function Page() {
  return (
    <LegalPage title="Gastgeberbedingungen" updated="Entwurf Dezember 2026">
      <h2>1. Leistung der Plattform</h2>
      <p>
        Die Plattform stellt Gastgebern in Phase 1 kostenlos eine Veröffentlichungs- und Reservierungsfunktion zur Verfügung. Es werden keine Zahlungen
        abgewickelt, keine Provisionen erhoben und keine Auszahlungen vorgenommen.
      </p>
      <h2>2. Pflichten der Gastgeber</h2>
      <ul>
        <li>Wahrheitsgemäße Angaben zu Person, Tätigkeit, Qualifikationen, Preisen und Ablauf</li>
        <li>Eigenverantwortliche Einhaltung von Gewerbe-, Steuer-, Versicherungs-, Hygiene- und Genehmigungspflichten</li>
        <li>Abschluss einer angemessenen Haftpflichtversicherung, bei risikoreichen Aktivitäten zwingend</li>
        <li>Nutzung von Teilnehmerdaten ausschließlich zur Durchführung des jeweiligen Termins</li>
        <li>Rechtzeitige Absage mit Begründung, wenn ein Termin nicht stattfinden kann</li>
        <li>Nur Bilder verwenden, an denen die nötigen Rechte bestehen</li>
      </ul>
      <h2>3. Prüfung</h2>
      <p>
        Wir prüfen Angaben und Nachweise stichprobenartig bzw. im angegebenen Umfang. Öffentlich wird genau angezeigt, was geprüft wurde. Eine Prüfung ersetzt
        nicht die eigene Verantwortung des Gastgebers.
      </p>
      <h2>4. Sperrung</h2>
      <p>Bei Verstößen können Profile und Angebote gesperrt werden. Kommende Termine werden dann abgesagt und Teilnehmende informiert.</p>
      <h2>5. Änderungen</h2>
      <p>Spätere kostenpflichtige Funktionen (z. B. Onlinezahlung, Provision) werden nur nach vorheriger Ankündigung und Zustimmung eingeführt.</p>
    </LegalPage>
  );
}
