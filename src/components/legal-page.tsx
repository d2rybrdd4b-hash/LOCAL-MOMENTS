import { AlertTriangle } from "lucide-react";

/** Rahmen für Rechtstexte. Alle Texte sind Entwürfe und müssen vor dem Livegang juristisch geprüft werden. */
export function LegalPage({ title, updated, children, draft = true }: { title: string; updated: string; children: React.ReactNode; draft?: boolean }) {
  return (
    <div className="container-page max-w-3xl py-10 lg:py-14">
      {draft && (
        <p className="mb-6 flex items-start gap-2 rounded-xl border border-amber/40 bg-amber-bg p-4 text-sm text-amber" role="note">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>Entwurf – nicht rechtsverbindlich geprüft.</strong> Dieser Text ist eine Vorlage und muss vor dem Livebetrieb von einer Rechtsanwältin bzw. einem
            Rechtsanwalt geprüft und mit den Betreiberangaben ergänzt werden. Platzhalter stehen in [eckigen Klammern].
          </span>
        </p>
      )}
      <h1 className="text-4xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted">Stand: {updated}</p>
      <div className="prose-aoc mt-8">{children}</div>
    </div>
  );
}
