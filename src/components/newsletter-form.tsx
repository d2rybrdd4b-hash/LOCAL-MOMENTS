"use client";
import { useActionState } from "react";
import { subscribeNewsletter, type FormState } from "@/actions/newsletter";

export function NewsletterForm({ locale }: { locale: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeNewsletter, {});
  if (state.ok) return <p className="rounded-xl bg-good-bg p-4 font-medium text-good" role="status">{state.message}</p>;
  return (
    <form action={action} className="space-y-2" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="nl-email" className="sr-only">E-Mail</label>
        <input id="nl-email" name="email" type="email" required autoComplete="email" placeholder={locale === "en" ? "Your email address" : "Deine E-Mail-Adresse"} className="field flex-1" aria-invalid={!!state.errors?.email} />
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <button className="btn-primary" disabled={pending}>
          {locale === "en" ? "Subscribe" : "Anmelden"}
        </button>
      </div>
      {(state.errors?.email || state.message) && <p className="text-sm text-danger" role="alert">{state.errors?.email ?? state.message}</p>}
      <p className="text-[13px] text-muted">
        {locale === "en" ? "Voluntary, separate from reservations. Double opt-in. " : "Freiwillig und unabhängig von Reservierungen. Mit Bestätigungslink (Double-Opt-in). "}
        <a href="/datenschutz" className="underline">{locale === "en" ? "Privacy" : "Datenschutz"}</a>
      </p>
    </form>
  );
}
