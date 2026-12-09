import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { verifyReservation } from "@/lib/booking";

export const metadata = { title: "Reservierung bestätigen", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const r = await verifyReservation(token);
  return (
    <div className="container-page max-w-xl py-16 text-center">
      {r.ok ? (
        <>
          <CheckCircle2 className="mx-auto size-16 text-good" />
          <h1 className="mt-4 text-4xl font-bold">Reservierung bestätigt</h1>
          <p className="mt-3 text-lg text-muted">
            Deine Reservierung <strong className="text-ink">{r.code}</strong> ist gespeichert. Alle Details haben wir dir per E-Mail geschickt.
          </p>
          <p className="mt-2 text-sm text-muted">Hinweis: Es wurde keine Zahlung abgewickelt. Bei kostenpflichtigen Erlebnissen zahlst du direkt beim Veranstalter.</p>
          <Link href={r.manageUrl.replace(/^https?:\/\/[^/]+/, "")} className="btn-primary mt-8">
            Reservierung ansehen
          </Link>
        </>
      ) : (
        <>
          <XCircle className="mx-auto size-16 text-danger" />
          <h1 className="mt-4 text-4xl font-bold">Bestätigung nicht möglich</h1>
          <p className="mt-3 text-lg text-muted">
            {r.error === "expired_full"
              ? "Die Haltefrist ist abgelaufen und inzwischen sind nicht mehr genügend Plätze frei. Bitte wähle einen anderen Termin."
              : r.error === "not_bookable"
                ? "Dieser Termin ist nicht mehr buchbar (abgesagt, vorbei oder Buchungsschluss erreicht)."
                : "Der Link ist ungültig oder wurde bereits verwendet. Prüfe, ob du die neueste E-Mail geöffnet hast."}
          </p>
          <Link href="/erlebnisse" className="btn-primary mt-8">Erlebnisse entdecken</Link>
        </>
      )}
    </div>
  );
}
