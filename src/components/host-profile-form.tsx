import type { HostProfile, Place } from "@/db/schema";
import { ActionForm, FieldError, SubmitButton } from "./action-form";
import { saveHostProfile } from "@/actions/host";
import { Avatar } from "./media";

const LANGS = [
  ["de", "Deutsch"],
  ["en", "Englisch"],
  ["fr", "Französisch"],
  ["it", "Italienisch"],
] as const;

export function HostProfileForm({ host, places, stay = false, submitLabel = "Weiter zu: Nachweise" }: { host: HostProfile | null; places: Place[]; stay?: boolean; submitLabel?: string }) {
  return (
    <ActionForm action={saveHostProfile} className="space-y-5">
      {stay && <input type="hidden" name="next" value="stay" />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="displayName">Öffentlicher Name *</label>
          <input id="displayName" name="displayName" className="field" required maxLength={80} defaultValue={host?.displayName ?? ""} placeholder="z. B. Stefanie Huber oder Drechslerei Berger" />
          <FieldError name="displayName" />
        </div>
        <div>
          <label className="label" htmlFor="tagline">Kurzbeschreibung *</label>
          <input id="tagline" name="tagline" className="field" required maxLength={80} defaultValue={host?.tagline ?? ""} placeholder="z. B. Sommelière & Genuss-Guide" />
          <FieldError name="tagline" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="bio">Über dich *</label>
        <textarea id="bio" name="bio" rows={5} className="field" required minLength={80} maxLength={1500} defaultValue={host?.bio ?? ""} placeholder="Wer bist du, was machst du, was ist dir bei deinen Erlebnissen wichtig?" />
        <p className="hint">Mindestens 80, höchstens 1.500 Zeichen. Bitte keine privaten Adressen.</p>
        <FieldError name="bio" />
      </div>
      <div>
        <label className="label" htmlFor="specialty">Qualifikationen & Erfahrung (öffentlich)</label>
        <textarea id="specialty" name="specialty" rows={2} className="field" maxLength={300} defaultValue={host?.specialty ?? ""} placeholder="z. B. Zertifizierte Sommelière (IHK) · seit 12 Jahren Weinberatung" />
        <p className="hint">Nur angeben, was du belegen kannst. Als „geprüft“ erscheint nur, was wir anhand von Nachweisen geprüft haben.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="placeId">Ort / Region *</label>
          <select id="placeId" name="placeId" className="field" required defaultValue={host?.placeId ?? ""}>
            <option value="" disabled>Bitte wählen</option>
            {places.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <FieldError name="placeId" />
        </div>
        <div>
          <label className="label" htmlFor="businessType">Art der Tätigkeit *</label>
          <select id="businessType" name="businessType" className="field" required defaultValue={host?.businessType ?? ""}>
            <option value="" disabled>Bitte wählen</option>
            <option value="gewerblich">Gewerblich (Gewerbeanmeldung)</option>
            <option value="freiberuflich">Freiberuflich</option>
            <option value="verein">Verein / gemeinnützig</option>
          </select>
          <FieldError name="businessType" />
        </div>
        <div>
          <label className="label" htmlFor="companyName">Firmen- oder Vereinsname</label>
          <input id="companyName" name="companyName" className="field" maxLength={120} defaultValue={host?.companyName ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="website">Website oder Social-Link</label>
          <input id="website" name="website" className="field" maxLength={200} defaultValue={host?.website ?? ""} placeholder="z. B. www.meine-berge.de" />
          <FieldError name="website" />
        </div>
        <div>
          <label className="label" htmlFor="publicEmail">Kontakt-E-Mail für Gäste</label>
          <input id="publicEmail" name="publicEmail" type="email" className="field" maxLength={200} defaultValue={host?.publicEmail ?? ""} />
          <p className="hint">Wird Teilnehmenden nach der Reservierung mitgeteilt.</p>
          <FieldError name="publicEmail" />
        </div>
        <div>
          <label className="label" htmlFor="publicPhone">Telefon für Gäste</label>
          <input id="publicPhone" name="publicPhone" type="tel" className="field" maxLength={40} defaultValue={host?.publicPhone ?? ""} />
        </div>
      </div>
      <fieldset>
        <legend className="label">Sprachen *</legend>
        <div className="flex flex-wrap gap-2">
          {LANGS.map(([v, l]) => (
            <label key={v} className="chip cursor-pointer has-[:checked]:border-forest has-[:checked]:bg-sage">
              <input type="checkbox" name="languages" value={v} defaultChecked={(host?.languages ?? ["de"]).includes(v)} className="accent-forest" /> {l}
            </label>
          ))}
        </div>
        <FieldError name="languages" />
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="avatar">Profilfoto</label>
          <div className="flex items-center gap-3">
            {host && <Avatar name={host.displayName} src={host.avatarPath} size={48} />}
            <input id="avatar" name="avatar" type="file" accept="image/jpeg,image/png,image/webp" className="field py-2 text-sm" />
          </div>
          <FieldError name="avatar" />
        </div>
        <div>
          <label className="label" htmlFor="header">Titelbild</label>
          <input id="header" name="header" type="file" accept="image/jpeg,image/png,image/webp" className="field py-2 text-sm" />
          <p className="hint">JPG, PNG oder WebP, max. 8 MB. Metadaten (z. B. GPS) werden entfernt.</p>
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="imageRights" className="mt-1 accent-forest" />
        <span>Ich habe die Rechte an hochgeladenen Bildern und die Einwilligung abgebildeter Personen.</span>
      </label>
      <FieldError name="imageRights" />
      <div className="flex justify-end border-t border-line pt-5">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}
