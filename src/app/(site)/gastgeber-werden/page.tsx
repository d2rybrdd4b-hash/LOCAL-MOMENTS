import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, CalendarCheck, HandCoins, Headset, Megaphone, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { onboardingState } from "@/lib/host-onboarding";
import { getFeaturedHosts } from "@/lib/queries";
import { HostPath, HostStepper } from "@/components/host-steps";
import { Avatar } from "@/components/media";

export const metadata = {
  title: "Gastgeber werden",
  description: "Biete deine Erlebnisse im Allgäu an: Wanderungen, Kurse, Verkostungen und mehr. Kostenlos in Phase 1, Bezahlung direkt zwischen dir und deinen Gästen.",
  alternates: { canonical: "/gastgeber-werden" },
};

const BENEFITS = [
  { icon: Megaphone, title: "Reichweite in der Region", text: "Einheimische und Gäste finden deine Termine nach Ort, Datum und Umkreis – auch über Partner-Hotels." },
  { icon: CalendarCheck, title: "Einfache Reservierung", text: "Teilnehmende reservieren mit bestätigter E-Mail. Du erhältst Teilnehmerliste, Benachrichtigungen und Mindestteilnehmer-Logik." },
  { icon: HandCoins, title: "Keine Gebühren in Phase 1", text: "Keine Provision, keine Onlinezahlung: Deine Gäste bezahlen direkt bei dir – so wie du es gewohnt bist." },
  { icon: ShieldCheck, title: "Geprüfte Gastgeber", text: "Wir prüfen Identität, Tätigkeit und – wo nötig – Qualifikationen. Öffentlich steht genau, was geprüft wurde." },
];

export default async function Page() {
  const user = await getCurrentUser();
  const st = await onboardingState(user);
  const hosts = (await getFeaturedHosts()).slice(0, 3);
  const status = st.host?.status;
  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[1.15fr_1fr] lg:py-12 xl:grid-cols-[1.1fr_1fr_0.75fr]">
      <section>
        <p className="text-xs font-semibold tracking-[0.25em] text-muted uppercase">Für lokale Expertinnen & Erlebnisgeber</p>
        <h1 className="mt-3 text-[40px] leading-[1.05] font-bold sm:text-[52px]">
          Werde Gastgeber beim Allgäu <span className="swoosh">Offline</span> Club.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-ink/85">
          Teile dein Wissen, deine Leidenschaft und dein Handwerk: Als Bergwanderführerin, Sommelier, Workshop-Leiter oder lokale Expertin kannst du bei uns
          Offline-Erlebnisse im Allgäu veröffentlichen.
        </p>
        <ul className="mt-7 space-y-5">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sage text-forest">
                <b.icon className="size-6" strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-lg font-semibold">{b.title}</p>
                <p className="text-muted">{b.text}</p>
              </div>
            </li>
          ))}
        </ul>
        {hosts.length > 0 && (
          <div className="mt-10">
            <div className="flex items-end justify-between">
              <h2 className="text-2xl font-bold">Gastgeber im Club</h2>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {hosts.map(({ host }) => (
                <Link key={host.id} href={`/gastgeber/${host.slug}`} className="card overflow-hidden hover:shadow-[var(--shadow-float)]">
                  <div className="relative aspect-[4/3] bg-sage">
                    {host.headerPath && <Image src={host.headerPath} alt="" fill sizes="200px" unoptimized={host.headerPath.startsWith("/media/")} className="object-cover" />}
                    {host.isDemo && <span className="absolute top-2 right-2 rounded bg-ink/70 px-1.5 py-0.5 text-[10px] font-semibold text-white uppercase">Demo</span>}
                  </div>
                  <div className="flex items-center gap-2 p-2.5">
                    <Avatar name={host.displayName} src={host.avatarPath} size={30} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{host.displayName.split(" ")[0]}</p>
                      <p className="truncate text-xs text-muted">{host.tagline}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="card self-start p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold">Gastgeber werden – in 4 Schritten</h2>
        <div className="mt-5 border-b border-line pb-6">
          <HostStepper current={st.current} done={st.done} />
        </div>
        {status === "approved" ? (
          <div className="mt-6">
            <p className="flex items-center gap-2 text-lg font-semibold text-good">
              <BadgeCheck className="size-5" /> Dein Gastgeberprofil ist freigegeben.
            </p>
            <Link href="/dashboard" className="btn btn-primary mt-5 w-full">
              Zum Gastgeber-Bereich <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : status === "submitted" ? (
          <div className="mt-6">
            <p className="text-lg font-semibold">Deine Bewerbung wird geprüft.</p>
            <p className="mt-1 text-muted">Wir melden uns per E-Mail. Bis dahin kannst du im Gastgeber-Bereich schon Erlebnisse als Entwurf vorbereiten.</p>
            <Link href="/dashboard" className="btn btn-primary mt-5 w-full">
              Erlebnisse vorbereiten <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : status === "rejected" || status === "suspended" ? (
          <div className="mt-6">
            <p className="text-lg font-semibold">Dein Gastgeberprofil ist derzeit nicht aktiv.</p>
            {st.host?.reviewNote && <p className="mt-1 text-muted">Hinweis der Prüfung: {st.host.reviewNote}</p>}
            <Link href="/kontakt" className="btn btn-secondary mt-5 w-full">Kontakt aufnehmen</Link>
          </div>
        ) : (
          <div className="mt-6">
            <h3 className="text-xl font-bold">Was du brauchst</h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink/85">
              <li>ein bestätigtes Konto (E-Mail-Adresse)</li>
              <li>ein kurzes Profil mit Foto und Beschreibung</li>
              <li>einen Identitätsnachweis und einen Nachweis deiner Tätigkeit (Gewerbeanmeldung, Freiberuf oder Verein)</li>
              <li>bei Touren mit erhöhtem Risiko: Qualifikation und Haftpflichtversicherung</li>
            </ul>
            {status === "changes_requested" && st.host?.reviewNote && (
              <p className="mt-4 rounded-xl bg-amber-bg p-3 text-sm text-amber">Bitte nachbessern: {st.host.reviewNote}</p>
            )}
            <Link href={st.nextHref} className="btn btn-primary mt-6 w-full">
              {!user ? "Jetzt Konto erstellen" : `Weiter mit Schritt ${st.current}`} <ArrowRight className="size-4" />
            </Link>
            {!user && (
              <p className="mt-3 text-center text-sm text-muted">
                Schon ein Konto?{" "}
                <Link href="/anmelden?next=/gastgeber-werden/profil" className="font-semibold text-forest underline">
                  Anmelden
                </Link>
              </p>
            )}
            <p className="mt-6 rounded-xl bg-cream p-4 text-sm text-ink/80">
              <strong>Wichtig:</strong> Du bietest deine Erlebnisse in eigenem Namen und auf eigene Verantwortung an (Gewerbe, Steuern, Versicherung,
              Genehmigungen). Der Club vermittelt nur die Reservierung und wickelt keine Zahlungen ab. Details in den{" "}
              <Link href="/gastgeberbedingungen" className="underline">Gastgeberbedingungen</Link>.
            </p>
            <p className="mt-3 text-sm text-muted">
              Nur ein kostenloses Treffen organisieren?{" "}
              <Link href="/treffen/neu" className="font-semibold text-forest underline">Dafür brauchst du kein Gastgeberprofil.</Link>
            </p>
          </div>
        )}
      </section>

      <aside className="hidden space-y-5 xl:block">
        <div className="rounded-[var(--radius-card)] bg-sage p-6">
          <h2 className="font-display text-2xl leading-tight font-bold">Dein Weg zum Gastgeber</h2>
          <HostPath done={st.done} />
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)]">
          <Image src="/demo/gastgeberin-kraeuter.jpg" alt="Gastgeberin bei einer Kräuterwanderung (Beispielbild)" fill sizes="320px" className="object-cover" />
          <span className="absolute bottom-2 left-2 rounded bg-ink/60 px-1.5 py-0.5 text-[10px] text-white">Beispielbild</span>
        </div>
        <div className="card flex gap-3 p-5">
          <Headset className="size-6 shrink-0 text-forest" />
          <div>
            <p className="font-semibold">Fragen zum Einstieg?</p>
            <p className="text-sm text-muted">Wir helfen dir gern persönlich beim Onboarding.</p>
            <Link href="/kontakt?thema=gastgeber" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-forest">
              Kontakt aufnehmen <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
