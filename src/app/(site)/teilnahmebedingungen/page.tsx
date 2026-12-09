import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Teilnahmebedingungen", alternates: { canonical: "/teilnahmebedingungen" } };

export default function Page() {
  return (
    <LegalPage title="Teilnahmebedingungen" updated="Entwurf Dezember 2026">
      <h2>1. Rolle der Plattform</h2>
      <p>
        Der Allgäu Offline Club vermittelt Reservierungen. Der Vertrag über die Teilnahme kommt ausschließlich zwischen dir und dem jeweiligen Gastgeber zustande.
        Inhalt, Durchführung und Sicherheit des Erlebnisses verantwortet der Gastgeber.
      </p>
      <h2>2. Reservierung</h2>
      <ul>
        <li>Eine Reservierung wird erst wirksam, wenn du deine E-Mail-Adresse über den zugesandten Link bestätigt hast. Bis dahin halten wir die Plätze für 30 Minuten.</li>
        <li>Mit der Reservierung verpflichtest du dich zur Teilnahme bzw. zur rechtzeitigen Stornierung.</li>
        <li>Eine Reservierung ist keine Zahlungsbestätigung.</li>
      </ul>
      <h2>3. Bezahlung</h2>
      <p>
        Die Bezahlung erfolgt direkt beim Veranstalter. Über diese Plattform wird keine Zahlung abgewickelt. Es fallen keine Plattformgebühren an. Die
        Zahlungsmodalitäten nennt der Gastgeber beim Angebot.
      </p>
      <h2>4. Mindestteilnehmerzahl</h2>
      <p>
        Viele Termine finden erst ab einer Mindestteilnehmerzahl statt. Wird sie bis zur angegebenen Entscheidungsfrist nicht erreicht, wird der Termin
        automatisch abgesagt und du wirst informiert. Ein einmal bestätigter Termin bleibt bestätigt, auch wenn später jemand storniert.
      </p>
      <h2>5. Stornierung</h2>
      <p>Siehe <Link href="/stornierung">Stornierung</Link> sowie die Stornobedingungen des jeweiligen Gastgebers.</p>
      <h2>6. Kostenlose Treffen</h2>
      <p>
        Kostenlose Gemeinschaftstreffen werden von Privatpersonen organisiert. Sie sind keine professionellen Leistungen; jede Person nimmt eigenverantwortlich
        teil. Es gelten die <Link href="/richtlinien">Community-Richtlinien</Link>.
      </p>
      <h2>7. Haftung</h2>
      <p>[Haftungsregelungen juristisch formulieren lassen.]</p>
    </LegalPage>
  );
}
