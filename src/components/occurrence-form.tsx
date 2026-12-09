import type { Offer } from "@/db/schema";
import { ActionForm, FieldError, SubmitButton } from "./action-form";
import { addOccurrences } from "@/actions/occurrences";
import { CalendarPlus } from "lucide-react";

export function OccurrenceForm({ offer, defaultDate }: { offer: Offer; defaultDate: string }) {
  const endDefault = (() => {
    const m = 10 * 60 + offer.durationMinutes;
    return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  })();
  return (
    <ActionForm action={addOccurrences} className="space-y-5">
      <input type="hidden" name="offerId" value={offer.id} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="date">Datum *</label>
          <input id="date" name="date" type="date" required min={defaultDate} defaultValue={defaultDate} className="field" />
          <FieldError name="date" />
        </div>
        <div>
          <label className="label" htmlFor="startTime">Beginn *</label>
          <input id="startTime" name="startTime" type="time" required defaultValue="10:00" className="field" />
          <FieldError name="startTime" />
        </div>
        <div>
          <label className="label" htmlFor="endTime">Ende *</label>
          <input id="endTime" name="endTime" type="time" required defaultValue={endDefault} className="field" />
          <FieldError name="endTime" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {offer.type === "experience" && (
          <div>
            <label className="label" htmlFor="price">Preis p. P. (€)</label>
            <input id="price" name="price" inputMode="decimal" className="field" placeholder={(offer.priceCents / 100).toFixed(2).replace(".", ",")} />
            <p className="hint">Leer = Standardpreis</p>
            <FieldError name="price" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="minParticipants">Mindestteilnehmerzahl *</label>
          <input id="minParticipants" name="minParticipants" type="number" min={1} max={500} required defaultValue={offer.type === "meetup" ? 1 : 4} className="field" />
          <FieldError name="minParticipants" />
        </div>
        <div>
          <label className="label" htmlFor="maxParticipants">Maximale Teilnehmerzahl *</label>
          <input id="maxParticipants" name="maxParticipants" type="number" min={1} max={500} required defaultValue={offer.type === "meetup" ? 12 : 10} className="field" />
          <FieldError name="maxParticipants" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="bookingHours">Reservierung möglich bis</label>
          <select id="bookingHours" name="bookingHours" className="field" defaultValue="2">
            <option value="0">Beginn</option>
            <option value="2">2 Stunden vorher</option>
            <option value="12">12 Stunden vorher</option>
            <option value="24">1 Tag vorher</option>
            <option value="48">2 Tage vorher</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="decisionHours">Entscheidung über Durchführung</label>
          <select id="decisionHours" name="decisionHours" className="field" defaultValue="48">
            <option value="12">12 Stunden vorher</option>
            <option value="24">1 Tag vorher</option>
            <option value="48">2 Tage vorher</option>
            <option value="72">3 Tage vorher</option>
            <option value="168">1 Woche vorher</option>
          </select>
          <p className="hint">Ist die Mindestzahl dann nicht erreicht, wird automatisch abgesagt und alle werden informiert.</p>
          <FieldError name="decisionHours" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="repeat">Wiederholung</label>
          <select id="repeat" name="repeat" className="field" defaultValue="none">
            <option value="none">Einmaliger Termin</option>
            <option value="weekly">Wöchentlich</option>
            <option value="biweekly">Alle 2 Wochen</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="count">Anzahl Termine (bei Wiederholung)</label>
          <input id="count" name="count" type="number" min={1} max={26} defaultValue={4} className="field" />
          <FieldError name="count" />
        </div>
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-start gap-2">
          <input type="checkbox" name="guaranteed" className="mt-1 accent-forest" />
          <span>
            Findet garantiert statt
            <span className="block text-sm text-muted">unabhängig von der Teilnehmerzahl</span>
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input type="checkbox" name="weatherDependent" className="mt-1 accent-forest" />
          <span>Wetterabhängig</span>
        </label>
      </div>
      <SubmitButton>
        <CalendarPlus className="size-4" /> Termin(e) anlegen
      </SubmitButton>
    </ActionForm>
  );
}
