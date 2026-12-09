import type { Availability } from "@/lib/availability";

export const OFFER_STATUS: Record<string, [string, string]> = {
  draft: ["Entwurf", "bg-sand-light text-ink/70"],
  pending_review: ["In Prüfung", "bg-amber-bg text-amber"],
  published: ["Veröffentlicht", "bg-good-bg text-good"],
  changes_requested: ["Änderungen erbeten", "bg-amber-bg text-amber"],
  rejected: ["Abgelehnt", "bg-danger-bg text-danger"],
  suspended: ["Gesperrt", "bg-danger-bg text-danger"],
  archived: ["Archiviert", "bg-sand-light text-ink/60"],
};

export function StatusBadge({ status, map = OFFER_STATUS }: { status: string; map?: Record<string, [string, string]> }) {
  const [label, cls] = map[status] ?? [status, "bg-sand-light"];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden /> {label}
    </span>
  );
}

/** Durchführungsstatus eines Termins (für Gastgeber). */
export function execLabel(a: Availability, status: string, min: number) {
  if (status === "cancelled") return ["Abgesagt", "bg-danger-bg text-danger"] as const;
  if (status === "completed") return ["Durchgeführt", "bg-sand-light text-ink/70"] as const;
  if (a.executionState === "guaranteed") return ["Findet garantiert statt", "bg-good-bg text-good"] as const;
  if (a.executionState === "confirmed") return ["Durchführung bestätigt", "bg-good-bg text-good"] as const;
  if (a.executionState === "min_reached") return ["Mindestzahl erreicht", "bg-good-bg text-good"] as const;
  return [`Noch ${a.missingForMin} bis Mindestzahl (${min})`, "bg-amber-bg text-amber"] as const;
}

export function ExecBadge({ a, status, min }: { a: Availability; status: string; min: number }) {
  const [l, c] = execLabel(a, status, min);
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${c}`}>{l}</span>;
}

export function CapacityBar({ taken, max, min }: { taken: number; max: number; min?: number }) {
  const pct = Math.min(100, Math.round((taken / Math.max(1, max)) * 100));
  return (
    <div className="min-w-24">
      <p className="text-sm font-semibold">
        {taken} / {max}
      </p>
      <div className="relative mt-1 h-1.5 rounded-full bg-sand-light" role="img" aria-label={`${taken} von ${max} Plätzen belegt`}>
        <div className="h-full rounded-full bg-olive" style={{ width: `${pct}%` }} />
        {min && min > 1 && min < max && <span className="absolute -top-0.5 h-2.5 w-0.5 bg-ink/50" style={{ left: `${(min / max) * 100}%` }} title={`Mindestteilnehmerzahl ${min}`} />}
      </div>
    </div>
  );
}

export function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink/80">
        {icon} {label}
      </p>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      {sub && <p className="text-sm text-muted">{sub}</p>}
    </div>
  );
}

export function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export const HOST_STATUS: Record<string, [string, string]> = {
  draft: ["Entwurf", "bg-sand-light text-ink/70"],
  submitted: ["Eingereicht", "bg-amber-bg text-amber"],
  approved: ["Freigegeben", "bg-good-bg text-good"],
  changes_requested: ["Änderungen erbeten", "bg-amber-bg text-amber"],
  rejected: ["Abgelehnt", "bg-danger-bg text-danger"],
  suspended: ["Gesperrt", "bg-danger-bg text-danger"],
};
