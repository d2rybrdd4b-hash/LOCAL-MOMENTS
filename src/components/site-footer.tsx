import Link from "next/link";
import { getDict } from "@/lib/i18n";
import { brand } from "@/config/brand";
import { LogoMark } from "./icons";

export async function SiteFooter() {
  const { t } = await getDict();
  const col = (title: string, items: [string, string][]) => (
    <div>
      <h2 className="mb-3 font-sans text-sm font-bold tracking-wide text-white/90 uppercase">{title}</h2>
      <ul className="space-y-2 text-[15px] text-white/75">
        {items.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="hover:text-white hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="no-print mt-20 bg-forest-dark pb-24 text-white lg:pb-0">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-auto text-sage" />
            <span className="font-display text-xl font-bold">{brand.name}</span>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-white/75">{t.footer.tagline}</p>
          <p className="mt-4 inline-block rounded-lg bg-white/10 px-3 py-2 text-[13px] text-white/80">{t.footer.noPayment}</p>
        </div>
        {col(t.footer.platform, [
          ["/erlebnisse", t.nav.explore],
          ["/treffen", t.nav.meetups],
          ["/erlebnisse?view=kalender", t.nav.calendar],
          ["/ueber-uns", t.nav.about],
          ["/kontakt", t.footer.contact],
        ])}
        {col(t.footer.hosts, [
          ["/gastgeber-werden", t.nav.becomeHost],
          ["/treffen/neu", t.nav.meetups],
          ["/partner", t.footer.partners],
          ["/richtlinien", t.footer.guidelines],
          ["/melden", t.footer.report],
        ])}
        {col(t.footer.legal, [
          ["/impressum", t.footer.imprint],
          ["/datenschutz", t.footer.privacy],
          ["/teilnahmebedingungen", t.footer.termsParticipants],
          ["/gastgeberbedingungen", t.footer.termsHosts],
          ["/stornierung", t.footer.cancellation],
        ])}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-[13px] text-white/60 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} {brand.name} · Arbeitstitel</span>
          <span>Gemacht im Allgäu – damit du öfter offline bist.</span>
        </div>
      </div>
    </footer>
  );
}
