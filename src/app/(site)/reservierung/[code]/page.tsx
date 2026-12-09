import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { CalendarPlus, MapPin, Users, Wallet, Info } from "lucide-react";
import { db } from "@/db";
import { occurrences } from "@/db/schema";
import { getReservationByManageToken } from "@/lib/booking";
import { formatDateLong, formatTime, formatDateTime } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { cancelByLink } from "@/actions/booking";

export const metadata = { title: "Meine Reservierung", robots: { index: false } };

const STATUS: Record<string, [string, string]> = {
  pending_verification: ["E-Mail-Bestätigung ausstehend", "bg-amber-bg text-amber"],
  active: ["Reserviert", "bg-good-bg text-good"],
  cancelled: ["Storniert", "bg-danger-bg text-danger"],
  expired: ["Abgelaufen (nicht bestätigt)", "bg-sand-light text-muted"],
};

export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string; storniert?: string }> }) {
  const { code } = await params;
  const { t: token = "", storniert } = await searchParams;
  const res = await getReservationByManageToken(code, token);
  if (!res) notFound();
  const [occ] = await db.select().from(occurrences).where(eq(occurrences.id, res.occurrenceId));
  const s = res.snapshot;
  const tz = s.timezone;
  const [label, tone] = STATUS[res.status];
  const started = occ.startsAt <= new Date();
  const exec =
    occ.status === "cancelled"
      ? `Termin abgesagt${occ.cancelReason ? `: ${occ.cancelReason}` : ""}`
      : occ.status === "confirmed" || occ.guaranteed
        ? "Durchführung bestätigt – der Termin findet statt."
        : `Durchführung noch offen – findet ab ${occ.minParticipants} Teilnehmenden statt${occ.decisionDeadline ? `. Entscheidung bis ${formatDateTime(occ.decisionDeadline, tz)}` : ""}.`;

  return (
    <div className="container-page max-w-2xl py-10">
      {storniert === "1" && <p className="mb-4 rounded-xl bg-good-bg p-3 font-medium text-good" role="status">Deine Reservierung wurde storniert. Der Platz ist wieder frei.</p>}
      {storniert === "0" && <p className="mb-4 rounded-xl bg-danger-bg p-3 font-medium text-danger" role="alert">Stornierung nicht möglich (bereits storniert oder Termin hat begonnen).</p>}
      <p className="text-sm font-semibold tracking-wide text-muted uppercase">Reservierung {res.code}</p>
      <h1 className="mt-1 text-4xl font-bold">{s.offerTitle}</h1>
      <span className={`mt-3 inline-block rounded-lg px-3 py-1 text-sm font-semibold ${tone}`}>{label}</span>

      <div className="card mt-6 divide-y divide-line">
        <div className="p-4">
          <p className="font-semibold">{formatDateLong(s.startsAt, tz)}</p>
          <p className="text-muted">{formatTime(s.startsAt, tz)} – {formatTime(s.endsAt, tz)} Uhr</p>
          <p className={`mt-1 text-sm font-medium ${occ.status === "cancelled" ? "text-danger" : occ.status === "confirmed" || occ.guaranteed ? "text-good" : "text-amber"}`}>{exec}</p>
        </div>
        <div className="flex gap-3 p-4"><MapPin className="size-5 text-olive" /><div><p className="font-semibold">{s.meetingPoint}</p><p className="text-muted">{s.placeName}</p></div></div>
        <div className="flex gap-3 p-4"><Users className="size-5 text-olive" /><p>{res.seats} {res.seats === 1 ? "Person" : "Personen"} · {res.name} · {res.email}</p></div>
        <div className="flex gap-3 p-4">
          <Wallet className="size-5 text-olive" />
          <div>
            <p className="font-semibold">{res.totalCents === 0 ? "Kostenlos" : `${formatMoney(res.totalCents, res.currency)} gesamt (${formatMoney(res.unitPriceCents, res.currency)} pro Person)`}</p>
            {res.totalCents > 0 && <p className="text-sm text-muted">Bezahlung direkt beim Veranstalter. Über die Plattform wurde keine Zahlung abgewickelt. {s.paymentTerms}</p>}
          </div>
        </div>
        <div className="flex gap-3 p-4"><Info className="size-5 text-olive" /><div className="text-sm"><p><strong>Gastgeber:</strong> {s.hostName}{s.hostContact ? ` · ${s.hostContact}` : ""}</p>{s.cancellationPolicy && <p className="mt-1 text-muted"><strong>Stornobedingungen:</strong> {s.cancellationPolicy}</p>}</div></div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {res.status === "active" && occ.status !== "cancelled" && (
          <a href={`/api/ics/${res.code}?t=${encodeURIComponent(token)}`} className="btn-secondary">
            <CalendarPlus className="size-5" /> In Kalender eintragen
          </a>
        )}
        <Link href={`/erlebnis/${s.offerSlug}`} className="btn-ghost">Zum Erlebnis</Link>
      </div>

      {["active", "pending_verification"].includes(res.status) && !started && occ.status !== "cancelled" && (
        <form action={cancelByLink} className="card mt-8 border-danger/30 p-5">
          <h2 className="font-sans text-lg font-bold">Reservierung stornieren</h2>
          <p className="mt-1 text-sm text-muted">Die Plätze werden sofort für andere freigegeben. Bitte beachte die Stornobedingungen des Veranstalters.</p>
          <input type="hidden" name="reservationId" value={res.id} />
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="code" value={res.code} />
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" required className="size-5 accent-danger" /> Ja, ich möchte stornieren.</label>
          <button className="btn-danger mt-3">Verbindlich stornieren</button>
        </form>
      )}
    </div>
  );
}
