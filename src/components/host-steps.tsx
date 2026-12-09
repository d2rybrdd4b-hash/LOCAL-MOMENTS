import Link from "next/link";
import { Check } from "lucide-react";

export const HOST_STEPS = [
  { title: "Konto erstellen", sub: "Zugang anlegen & E-Mail bestätigen", href: "/registrieren?next=/gastgeber-werden/profil" },
  { title: "Profil ausfüllen", sub: "Zeig, wer du bist und was du machst", href: "/gastgeber-werden/profil" },
  { title: "Nachweise hochladen", sub: "Identität & Tätigkeit, ggf. Qualifikationen", href: "/gastgeber-werden/nachweise" },
  { title: "Prüfung & Freigabe", sub: "Wir prüfen i. d. R. innerhalb weniger Werktage", href: "/gastgeber-werden/pruefung" },
];

/** Horizontale Schrittanzeige (Formularkopf). */
export function HostStepper({ current, done }: { current: number; done: boolean[] }) {
  return (
    <ol className="flex items-start" aria-label="Fortschritt">
      {HOST_STEPS.map((s, i) => {
        const n = i + 1;
        const active = n === current;
        const ok = done[i] && !active;
        const reachable = n === 1 ? !done[0] : done[i - 1] || done[i];
        const inner = (
          <>
            <span
              className={`relative z-10 grid size-9 place-items-center rounded-full border-2 text-sm font-bold ${
                active ? "border-forest bg-forest text-white" : ok ? "border-forest bg-sage text-forest" : "border-line bg-paper text-muted"
              }`}
            >
              {ok ? <Check className="size-4" /> : n}
            </span>
            <span className={`mt-2 block text-center text-[12px] leading-tight sm:text-[13px] ${active ? "font-semibold text-ink" : "text-muted"}`}>{s.title}</span>
          </>
        );
        return (
          <li key={s.title} className="relative flex flex-1 flex-col items-center" aria-current={active ? "step" : undefined}>
            {i > 0 && <span className={`absolute top-[18px] right-1/2 left-[-50%] h-0.5 ${done[i - 1] ? "bg-forest" : "bg-line"}`} aria-hidden />}
            {reachable && !active && n > 1 ? (
              <Link href={s.href} className="flex flex-col items-center hover:opacity-80">
                {inner}
              </Link>
            ) : (
              <span className="flex flex-col items-center">{inner}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Vertikale Variante für die Seitenleiste ("Dein Weg zum Gastgeber"). */
export function HostPath({ done }: { done: boolean[] }) {
  return (
    <ol className="mt-4 space-y-0">
      {HOST_STEPS.map((s, i) => (
        <li key={s.title} className="relative flex gap-3 pb-5 last:pb-0">
          {i < HOST_STEPS.length - 1 && <span className="absolute top-7 bottom-0 left-[13px] w-px bg-sage-dark" aria-hidden />}
          <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${done[i] ? "border-forest bg-forest text-white" : "border-sage-dark bg-paper"}`}>
            {done[i] && <Check className="size-4" />}
          </span>
          <div>
            <p className="font-semibold leading-tight">{s.title}</p>
            <p className="text-sm text-muted">{s.sub}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function OnboardingCard({ step, current, done, title, sub, children }: { step: number; current: number; done: boolean[]; title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="card p-5 sm:p-8">
      <h1 className="font-display text-2xl font-bold sm:text-[28px]">Gastgeber werden – in 4 Schritten</h1>
      <div className="mt-5 border-b border-line pb-6">
        <HostStepper current={current} done={done} />
      </div>
      <h2 className="mt-6 font-display text-2xl font-bold">
        {step}. {title}
      </h2>
      <p className="mt-1 text-muted">{sub}</p>
      <div className="mt-5">{children}</div>
    </div>
  );
}
