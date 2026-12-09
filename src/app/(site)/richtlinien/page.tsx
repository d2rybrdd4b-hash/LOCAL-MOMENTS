import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Community-Richtlinien", alternates: { canonical: "/richtlinien" } };

export default function Page() {
  return (
    <LegalPage title="Community-Richtlinien" updated="Entwurf Dezember 2026">
      <p>Der Allgäu Offline Club soll Menschen offline zusammenbringen – respektvoll, sicher und ohne Druck.</p>
      <h2>Für alle</h2>
      <ul>
        <li>Respektvoller Umgang, keine Diskriminierung, keine Belästigung</li>
        <li>Keine Kontaktdaten anderer weitergeben; keine privaten Wohnadressen als Treffpunkt</li>
        <li>Der Club ist keine Dating-Plattform und kein soziales Netzwerk: kein Feed, keine Follower, keine Likes</li>
        <li>Fragen zu Angeboten sind für organisatorische Themen gedacht und werden moderiert</li>
      </ul>
      <h2>Kostenlose Treffen</h2>
      <ul>
        <li>Wirklich kostenlos und nicht kommerziell – kein verstecktes Verkaufen, keine Werbeveranstaltung</li>
        <li>Öffentlicher Treffpunkt; eigene Kosten (z. B. Getränke) ehrlich angeben</li>
        <li>Keine Umgehung professioneller Anforderungen: Geführte Bergtouren, Klettern, Kurse mit Sicherheitsrisiko o. Ä. nur durch geprüfte Gastgeber</li>
      </ul>
      <h2>Erlebnisse</h2>
      <ul>
        <li>Ehrliche Beschreibung, echte Fotos, keine künstliche Verknappung oder erfundene Bewertungen</li>
        <li>Preise vollständig angeben; Bezahlung erfolgt direkt beim Gastgeber</li>
      </ul>
      <p>Verstöße kannst du jederzeit <Link href="/melden">melden</Link>.</p>
    </LegalPage>
  );
}
