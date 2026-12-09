"use client";
import Link from "next/link";
import { Menu, X, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type L = { href: string; label: string };

export function MobileMenu({
  links,
  accountLinks,
  loggedIn,
  labels,
  lang,
}: {
  links: L[];
  accountLinks: L[];
  loggedIn: boolean;
  labels: { menu: string; login: string; register: string; logout: string; favorites: string };
  lang: { current: string; de: string; en: string };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    // Menü bei Navigation schließen (State-Anpassung während des Renderns statt Effekt)
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <div className="xl:hidden">
      <div className="flex items-center gap-1.5">
        <Link href={loggedIn ? "/konto" : "/anmelden"} aria-label={loggedIn ? "Mein Konto" : labels.login} className="grid size-11 place-items-center rounded-xl bg-sand-light text-ink">
          <UserRound className="size-5" />
        </Link>
        <button type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-xl bg-sand-light text-ink">
          <Menu className="size-5" />
          <span className="sr-only">{labels.menu}</span>
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={labels.menu}>
          <button className="absolute inset-0 bg-ink/40" aria-label="Menü schließen" onClick={() => setOpen(false)} />
          <nav id="mobile-nav" className="absolute top-0 right-0 flex h-full w-[86%] max-w-sm flex-col gap-1 overflow-y-auto bg-cream p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-xl font-bold">{labels.menu}</span>
              <button onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-xl bg-sand-light" aria-label="Schließen">
                <X className="size-5" />
              </button>
            </div>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-xl px-4 py-3.5 text-lg font-medium hover:bg-sage/60">
                {l.label}
              </Link>
            ))}
            <Link href="/merkliste" className="rounded-xl px-4 py-3.5 text-lg font-medium hover:bg-sage/60">
              {labels.favorites}
            </Link>
            <div className="my-3 border-t border-line" />
            {accountLinks.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-xl px-4 py-3 text-base font-medium hover:bg-sage/60">
                {l.label}
              </Link>
            ))}
            {loggedIn ? (
              <form action="/abmelden" method="post">
                <button className="w-full rounded-xl px-4 py-3 text-left text-base font-medium hover:bg-sage/60">{labels.logout}</button>
              </form>
            ) : (
              <div className="grid gap-2 pt-1">
                <Link href="/anmelden" className="btn-secondary">
                  {labels.login}
                </Link>
                <Link href="/registrieren" className="btn-primary">
                  {labels.register}
                </Link>
              </div>
            )}
            <div className="mt-auto flex gap-2 pt-6">
              <a href={lang.de} className={`chip ${lang.current === "de" ? "!bg-forest !text-white" : ""}`}>
                Deutsch
              </a>
              <a href={lang.en} className={`chip ${lang.current === "en" ? "!bg-forest !text-white" : ""}`}>
                English
              </a>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
