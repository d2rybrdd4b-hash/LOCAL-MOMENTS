import Link from "next/link";
import { Heart, UserRound, LayoutDashboard, ShieldCheck, LogOut, CalendarCheck } from "lucide-react";
import { getCurrentUser, getHostProfileForUser, isStaff } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { Logo } from "./icons";
import { MobileMenu } from "./mobile-menu";
import { headers } from "next/headers";

export async function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const { t, locale } = await getDict();
  const user = await getCurrentUser();
  const host = user ? await getHostProfileForUser(user.id) : null;
  const path = (await headers()).get("x-aoc-path") ?? "/";
  const links = [
    { href: "/erlebnisse", label: t.nav.explore },
    { href: "/treffen", label: t.nav.meetups },
    { href: "/erlebnisse?view=kalender", label: t.nav.calendar },
    { href: "/gastgeber-werden", label: t.nav.becomeHost },
    { href: "/ueber-uns", label: t.nav.about },
  ];
  const langHref = (l: string) => `/api/lang?l=${l}&next=${encodeURIComponent(path)}`;
  const accountLinks = user
    ? [
        { href: "/konto", label: t.nav.account, icon: "user" },
        { href: "/dashboard", label: host ? t.nav.dashboard : locale === "en" ? "My meetups" : "Meine Treffen & Angebote", icon: "dashboard" },
        ...(isStaff(user) ? [{ href: "/admin", label: t.nav.admin, icon: "admin" }] : []),
      ]
    : [];

  return (
    <header className={`no-print sticky top-0 z-40 border-b border-line/70 bg-cream/92 backdrop-blur-md ${overlay ? "" : ""}`}>
      <div className="container-page flex h-16 items-center gap-6 lg:h-[72px]">
        <Link href="/" aria-label="Startseite" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Hauptnavigation" className="hidden flex-1 items-center justify-center gap-0.5 xl:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-2.5 py-2 text-[15px] font-medium whitespace-nowrap text-ink/85 transition hover:bg-sage/60 hover:text-forest">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <div className="hidden items-center rounded-lg border border-line text-xs font-semibold sm:flex" aria-label={t.common.language}>
            <a href={langHref("de")} hrefLang="de" aria-current={locale === "de"} className={`rounded-l-lg px-2 py-1.5 ${locale === "de" ? "bg-forest text-white" : "text-muted hover:text-ink"}`}>
              DE
            </a>
            <a href={langHref("en")} hrefLang="en" aria-current={locale === "en"} className={`rounded-r-lg px-2 py-1.5 ${locale === "en" ? "bg-forest text-white" : "text-muted hover:text-ink"}`}>
              EN
            </a>
          </div>
          <Link href="/merkliste" aria-label={t.nav.favorites} className="hidden size-10 place-items-center rounded-lg text-ink hover:bg-sage/60 sm:grid">
            <Heart className="size-5" />
          </Link>
          {user ? (
            <details className="relative hidden xl:block">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold hover:bg-sage/60">
                <span className="grid size-8 place-items-center rounded-full bg-sage text-forest">{user.name.slice(0, 1).toUpperCase()}</span>
                <span className="max-w-[140px] truncate">{user.name}</span>
              </summary>
              <div className="card absolute right-0 mt-2 w-60 p-2">
                <Link href="/konto" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-sage/50">
                  <UserRound className="size-4" /> {t.nav.account}
                </Link>
                <Link href="/konto#reservierungen" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-sage/50">
                  <CalendarCheck className="size-4" /> {t.nav.mReservations}
                </Link>
                <Link href="/dashboard" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-sage/50">
                  <LayoutDashboard className="size-4" /> {host ? t.nav.dashboard : locale === "en" ? "My meetups" : "Meine Treffen & Angebote"}
                </Link>
                {isStaff(user) && (
                  <Link href="/admin" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-sage/50">
                    <ShieldCheck className="size-4" /> {t.nav.admin}
                  </Link>
                )}
                <form action="/abmelden" method="post" className="mt-1 border-t border-line pt-1">
                  <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-sage/50">
                    <LogOut className="size-4" /> {t.nav.logout}
                  </button>
                </form>
              </div>
            </details>
          ) : (
            <div className="hidden items-center gap-2 xl:flex">
              <Link href="/anmelden" className="btn-ghost btn-sm">
                <UserRound className="size-4" /> {t.nav.login}
              </Link>
              <Link href="/registrieren" className="btn-primary btn-sm">
                {t.nav.register}
              </Link>
            </div>
          )}
          <MobileMenu
            links={links}
            accountLinks={accountLinks}
            loggedIn={!!user}
            labels={{ menu: t.nav.menu, login: t.nav.login, register: t.nav.register, logout: t.nav.logout, favorites: t.nav.favorites }}
            lang={{ current: locale, de: langHref("de"), en: langHref("en") }}
          />
        </div>
      </div>
    </header>
  );
}
