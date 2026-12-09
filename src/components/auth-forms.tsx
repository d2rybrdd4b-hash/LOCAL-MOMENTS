"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { login, register, requestMagicLink, requestPasswordReset, setNewPassword, type AuthState } from "@/actions/auth";

function Msg({ s }: { s: AuthState }) {
  if (!s) return null;
  if (s.message) return <p className="rounded-xl bg-good-bg p-3 text-sm font-medium text-good" role="status">{s.message}</p>;
  if (s.error) return <p className="rounded-xl bg-danger-bg p-3 text-sm font-medium text-danger" role="alert">{s.error}</p>;
  return null;
}

function FieldError({ s, name }: { s: AuthState; name: string }) {
  const m = s?.fields?.[name];
  return m ? <p className="mt-1 text-sm text-danger" id={`${name}-err`}>{m}</p> : null;
}

export function PasswordField({ name = "password", autoComplete, s, withRules = false }: { name?: string; autoComplete: string; s: AuthState; withRules?: boolean }) {
  const [show, setShow] = useState(false);
  const [v, setV] = useState("");
  const rules: [string, boolean][] = [
    ["Mind. 10 Zeichen", v.length >= 10],
    ["Groß- & Kleinbuchstaben", /[a-zäöü]/.test(v) && /[A-ZÄÖÜ]/.test(v)],
    ["Zahl oder Sonderzeichen", /[\d\W_]/.test(v)],
  ];
  return (
    <div>
      <label htmlFor={name} className="label">Passwort</label>
      <div className="relative">
        <input id={name} name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} className="field pr-12" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={!!s?.fields?.[name]} aria-describedby={`${name}-err`} />
        <button type="button" onClick={() => setShow(!show)} className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-sage" aria-label={show ? "Passwort verbergen" : "Passwort anzeigen"}>
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      {withRules && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          {rules.map(([l, ok]) => (
            <li key={l} className={`inline-flex items-center gap-1 ${ok ? "text-good" : "text-muted"}`}>
              {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />} {l}
            </li>
          ))}
        </ul>
      )}
      <FieldError s={s} name={name} />
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"pw" | "link">("pw");
  const [s1, a1, p1] = useActionState<AuthState, FormData>(login, null);
  const [s2, a2, p2] = useActionState<AuthState, FormData>(requestMagicLink, null);
  return (
    <div>
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-sand-light p-1" role="tablist">
        <button role="tab" aria-selected={mode === "pw"} onClick={() => setMode("pw")} className={`rounded-lg py-2 text-sm font-semibold ${mode === "pw" ? "bg-paper shadow-sm" : "text-muted"}`}>Mit Passwort</button>
        <button role="tab" aria-selected={mode === "link"} onClick={() => setMode("link")} className={`rounded-lg py-2 text-sm font-semibold ${mode === "link" ? "bg-paper shadow-sm" : "text-muted"}`}>Per E-Mail-Link</button>
      </div>
      {mode === "pw" ? (
        <form action={a1} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="email" className="label">E-Mail</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="field" />
          </div>
          <PasswordField autoComplete="current-password" s={s1} />
          <Msg s={s1} />
          <button className="btn-primary w-full" disabled={p1}>Anmelden</button>
          <p className="text-center text-sm"><Link href="/passwort-vergessen" className="text-forest underline">Passwort vergessen?</Link></p>
        </form>
      ) : (
        <form action={a2} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="email2" className="label">E-Mail</label>
            <input id="email2" name="email" type="email" required autoComplete="email" className="field" />
            <FieldError s={s2} name="email" />
          </div>
          <Msg s={s2} />
          <button className="btn-primary w-full" disabled={p2}>Login-Link senden</button>
          <p className="text-center text-[13px] text-muted">Du erhältst einen einmaligen Link, der 20 Minuten gültig ist.</p>
        </form>
      )}
    </div>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [s, a, p] = useActionState<AuthState, FormData>(register, null);
  if (s?.message) return <Msg s={s} />;
  return (
    <form action={a} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div>
        <label htmlFor="name" className="label">Name</label>
        <input id="name" name="name" required autoComplete="name" className="field" aria-invalid={!!s?.fields?.name} />
        <FieldError s={s} name="name" />
      </div>
      <div>
        <label htmlFor="email" className="label">E-Mail</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" aria-invalid={!!s?.fields?.email} />
        <FieldError s={s} name="email" />
      </div>
      <PasswordField autoComplete="new-password" s={s} withRules />
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="terms" className="mt-0.5 size-5 shrink-0 accent-forest" />
        <span>Ich akzeptiere die <Link href="/teilnahmebedingungen" className="underline" target="_blank">Teilnahmebedingungen</Link>, die <Link href="/richtlinien" className="underline" target="_blank">Community-Richtlinien</Link> und habe die <Link href="/datenschutz" className="underline" target="_blank">Datenschutzerklärung</Link> gelesen.</span>
      </label>
      <FieldError s={s} name="terms" />
      <Msg s={s} />
      <button className="btn-primary w-full" disabled={p}>Kostenlos registrieren</button>
      <p className="text-center text-[13px] text-muted">Kein Newsletter, keine Werbung – außer du meldest dich ausdrücklich dafür an.</p>
    </form>
  );
}

export function ForgotForm() {
  const [s, a, p] = useActionState<AuthState, FormData>(requestPasswordReset, null);
  return (
    <form action={a} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">E-Mail</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <Msg s={s} />
      <button className="btn-primary w-full" disabled={p}>Link anfordern</button>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [s, a, p] = useActionState<AuthState, FormData>(setNewPassword, null);
  return (
    <form action={a} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <PasswordField autoComplete="new-password" s={s} withRules />
      <Msg s={s} />
      <button className="btn-primary w-full" disabled={p}>Passwort speichern</button>
    </form>
  );
}
