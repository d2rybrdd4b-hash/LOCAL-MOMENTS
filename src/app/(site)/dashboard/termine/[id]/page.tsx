import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Download, Trash2 } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { requireUser } from "@/lib/auth";
import { loadOwnOccurrence } from "@/lib/occurrence-access";
import { formatDateLong, formatDateTime, formatTime } from "@/lib/time";
import { formatMoney } from "@/lib/money";
import { ActionForm, FieldError, SubmitButton } from "@/components/action-form";
import { CapacityBar, ExecBadge } from "@/components/dashboard-ui";
import { cancelOccurrenceAction, confirmOccurrenceAction, deleteOccurrence, saveCompletionNote, setAttendance, updateOccurrence } from "@/actions/occurrences";

export const metadata = { title: "Termin" };

const RES_STATUS: Record<string, [string, string]> = {
  active: ["Bestätigt", "bg-good-bg text-good"],
  pending_verification: ["E-Mail offen", "bg-amber-bg text-amber"],
  cancelled: ["Storniert", "bg-sand-light text-ink/60"],
  expired: ["Abgelaufen", "bg-sand-light text-ink/60"],
};

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser({ verified: true });
  const d = await loadOwnOccurrence(user, id);
  if (!d) notFound();
  const { occ, offer, region, avail } = d;
  const tz = region.timezone;
  const now = new Date();
  const upcoming = occ.startsAt > now && ["scheduled", "confirmed"].includes(occ.status);
  const started = occ.startsAt <= now;
  const active = d.reservations.filter((r) => r.status === "active");
  const pending = d.reservations.filter((r) => r.status === "pending_verification" && r.holdExpiresAt && r.holdExpiresAt > now);
  const other = d.reservations.filter((r) => !active.includes(r) && !pending.includes(r));
  const sumOnSite = active.reduce((s, r) => s + r.totalCents, 0);

  return (
    <div className="space-y-5">
      <div>
        <Link href={`/dashboard/angebote/${offer.id}?schritt=termine`} className="text-sm text-muted hover:underline">← {offer.title}</Link>
        <h1 className="mt-1 text-3xl font-bold">{formatDateLong(occ.startsAt, tz)}</h1>
        <p className="text-muted">{formatTime(occ.startsAt, tz)}–{formatTime(occ.endsAt, tz)} Uhr · {offer.meetingPoint}, {d.place.name}</p>
      </div>
      {sp.bestaetigt && <p className="rounded-xl bg-good-bg p-3 text-sm font-medium text-good">Durchführung bestätigt. {sp.bestaetigt} Reservierung(en) wurden informiert.</p>}
      {sp.fehler === "loeschen" && <p className="rounded-xl bg-danger-bg p-3 text-sm text-danger">Termine mit Reservierungen können nicht gelöscht, nur abgesagt werden.</p>}
      {sp.fehler === "bestaetigen" && <p className="rounded-xl bg-danger-bg p-3 text-sm text-danger">Bestätigung nicht möglich.</p>}
      {occ.status === "cancelled" && (
        <p className="rounded-xl bg-danger-bg p-3 text-sm text-danger">
          Abgesagt am {occ.cancelledAt ? formatDateTime(occ.cancelledAt, tz) : "–"} ({occ.cancelledBy === "system" ? "automatisch" : occ.cancelledBy}): {occ.cancelReason}
        </p>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-sm font-semibold text-muted">Belegung</p>
          <div className="mt-2"><CapacityBar taken={avail.activeSeats} max={occ.maxParticipants} min={occ.minParticipants} /></div>
          {d.counts.heldSeats > 0 && <p className="mt-1 text-xs text-muted">+ {d.counts.heldSeats} kurzzeitig gehalten (E-Mail offen)</p>}
        </div>
        <div className="card p-4">
          <p className="text-sm font-semibold text-muted">Durchführung</p>
          <div className="mt-2"><ExecBadge a={avail} status={occ.status} min={occ.minParticipants} /></div>
          {occ.decisionDeadline && occ.status === "scheduled" && <p className="mt-1 text-xs text-muted">Automatische Entscheidung: {formatDateTime(occ.decisionDeadline, tz)}</p>}
        </div>
        <div className="card p-4">
          <p className="text-sm font-semibold text-muted">{occ.priceCents ? "Vor Ort zu kassieren (Info)" : "Preis"}</p>
          <p className="mt-1 font-display text-2xl font-bold">{occ.priceCents ? formatMoney(sumOnSite, occ.currency) : "kostenlos"}</p>
          {occ.priceCents > 0 && <p className="text-xs text-muted">{formatMoney(occ.priceCents, occ.currency)} p. P. – keine Zahlung über die Plattform</p>}
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 p-5 pb-3">
          <h2 className="text-xl font-bold">Teilnehmerliste ({active.reduce((s, r) => s + r.seats, 0)} Personen)</h2>
          <div className="flex gap-2 print:hidden">
            <a href={`/api/dashboard/termine/${occ.id}/csv`} className="btn btn-secondary btn-sm"><Download className="size-4" /> CSV</a>
            <PrintButton />
          </div>
        </div>
        {active.length === 0 ? (
          <p className="px-5 pb-5 text-muted">Noch keine bestätigten Reservierungen.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-cream text-left text-muted">
                <tr>
                  <th className="px-5 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Kontakt</th>
                  <th className="px-3 py-2 font-semibold">Personen</th>
                  <th className="px-3 py-2 font-semibold">Nachricht</th>
                  <th className="px-3 py-2 font-semibold">{started ? "Anwesenheit" : "Reservierung"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {active.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3 font-medium">{r.name}<span className="block font-mono text-xs text-muted">{r.code}</span></td>
                    <td className="px-3 py-3"><a href={`mailto:${r.email}`} className="underline">{r.email}</a>{r.phone && <span className="block">{r.phone}</span>}</td>
                    <td className="px-3 py-3">{r.seats}{r.totalCents > 0 && <span className="block text-xs text-muted">{formatMoney(r.totalCents, r.currency)} vor Ort</span>}</td>
                    <td className="max-w-56 px-3 py-3 text-ink/80">{r.note ?? "–"}</td>
                    <td className="px-3 py-3">
                      {started ? (
                        <div className="flex gap-1">
                          {(["attended", "no_show"] as const).map((v) => (
                            <form key={v} action={setAttendance}>
                              <input type="hidden" name="reservationId" value={r.id} />
                              <input type="hidden" name="value" value={r.attendance === v ? "unknown" : v} />
                              <button className={`chip text-xs ${r.attendance === v ? "!border-forest !bg-forest !text-white" : ""}`} aria-pressed={r.attendance === v}>
                                {v === "attended" ? "Anwesend" : "Nicht erschienen"}
                              </button>
                            </form>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted">seit {formatDateTime(r.verifiedAt ?? r.createdAt, tz)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {(pending.length > 0 || other.length > 0) && (
          <details className="border-t border-line px-5 py-3 text-sm">
            <summary className="cursor-pointer font-semibold text-muted">Weitere Reservierungen ({pending.length + other.length})</summary>
            <ul className="mt-2 space-y-1">
              {[...pending, ...other].map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2">
                  <span>{r.name} · {r.seats} P. · <span className="font-mono text-xs">{r.code}</span>{r.cancelReason ? ` – ${r.cancelReason}` : ""}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${RES_STATUS[r.status][1]}`}>{RES_STATUS[r.status][0]}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="border-t border-line px-5 py-3 text-xs text-muted">Teilnehmerdaten nur für die Durchführung dieses Termins verwenden (DSGVO). Keine Weitergabe, keine Werbung ohne Einwilligung.</p>
      </section>

      {upcoming && (
        <div className="grid gap-5 lg:grid-cols-2 print:hidden">
          <section className="card p-5">
            <h2 className="text-xl font-bold">Termin anpassen</h2>
            <ActionForm action={updateOccurrence} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={occ.id} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="minParticipants">Mindestzahl</label>
                  <input id="minParticipants" name="minParticipants" type="number" min={1} max={500} defaultValue={occ.minParticipants} disabled={occ.status === "confirmed" || occ.guaranteed} className="field" />
                  <FieldError name="minParticipants" />
                </div>
                <div>
                  <label className="label" htmlFor="maxParticipants">Höchstzahl</label>
                  <input id="maxParticipants" name="maxParticipants" type="number" min={1} max={500} defaultValue={occ.maxParticipants} className="field" />
                  <FieldError name="maxParticipants" />
                </div>
              </div>
              {(occ.status === "confirmed" || occ.guaranteed) && <input type="hidden" name="minParticipants" value={occ.minParticipants} />}
              {!occ.guaranteed && (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="guaranteed" className="mt-1 accent-forest" />
                  <span>Ab jetzt garantiert durchführen (kann nicht rückgängig gemacht werden)</span>
                </label>
              )}
              <SubmitButton className="btn btn-secondary">Speichern</SubmitButton>
            </ActionForm>
            {occ.status === "scheduled" && !occ.guaranteed && (
              <form action={confirmOccurrenceAction} className="mt-5 border-t border-line pt-4">
                <input type="hidden" name="id" value={occ.id} />
                <p className="mb-2 text-sm text-muted">Du führst den Termin auch mit {avail.activeSeats} Teilnehmenden durch? Dann bestätige jetzt – alle werden informiert.</p>
                <button className="btn btn-primary btn-sm"><CheckCircle2 className="size-4" /> Durchführung jetzt bestätigen</button>
              </form>
            )}
          </section>
          <section className="card p-5">
            <h2 className="text-xl font-bold text-danger">Termin absagen</h2>
            <p className="mt-1 text-sm text-muted">Alle {active.length + pending.length} Reservierungen werden storniert und per E-Mail mit deiner Begründung informiert.</p>
            <ActionForm action={cancelOccurrenceAction} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={occ.id} />
              <label className="label" htmlFor="reason">Begründung *</label>
              <textarea id="reason" name="reason" rows={3} className="field" minLength={10} maxLength={500} placeholder="z. B. Gewitterwarnung für den gesamten Vormittag" />
              <FieldError name="reason" />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="confirm" className="mt-1 accent-danger" />
                <span>Ich möchte diesen Termin verbindlich absagen.</span>
              </label>
              <FieldError name="confirm" />
              <SubmitButton className="btn btn-danger">Termin absagen</SubmitButton>
            </ActionForm>
            {d.reservations.length === 0 && (
              <form action={deleteOccurrence} className="mt-4 border-t border-line pt-4">
                <input type="hidden" name="id" value={occ.id} />
                <button className="btn btn-ghost btn-sm text-danger"><Trash2 className="size-4" /> Termin ohne Reservierungen löschen</button>
              </form>
            )}
          </section>
        </div>
      )}

      {started && occ.status !== "cancelled" && (
        <section className="card p-5 print:hidden">
          <h2 className="text-xl font-bold">Durchführung dokumentieren</h2>
          <form action={saveCompletionNote} className="mt-3 space-y-3">
            <input type="hidden" name="id" value={occ.id} />
            <textarea name="note" rows={3} className="field" maxLength={1000} defaultValue={occ.completionNote ?? ""} placeholder="z. B. Durchgeführt mit 6 Personen, Route wegen Nässe verkürzt." />
            <button className="btn btn-secondary btn-sm">Notiz speichern</button>
          </form>
        </section>
      )}
    </div>
  );
}
