"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, ListChecks, Megaphone, Mountain, UserRound } from "lucide-react";

const ITEMS = [
  { href: "/dashboard", label: "Übersicht", icon: Home, exact: true },
  { href: "/dashboard/angebote", label: "Meine Angebote", icon: Mountain },
  { href: "/dashboard/reservierungen", label: "Reservierungen", icon: ListChecks },
  { href: "/dashboard/kalender", label: "Kalender", icon: CalendarDays },
  { href: "/dashboard/material", label: "Werbematerial", icon: Megaphone },
  { href: "/dashboard/profil", label: "Profil & Nachweise", icon: UserRound, hostOnly: true },
];

export function DashboardNav({ isHost }: { isHost: boolean }) {
  const path = usePathname();
  const items = ITEMS.filter((i) => !i.hostOnly || isHost);
  const active = (i: (typeof ITEMS)[number]) => (i.exact ? path === i.href : path.startsWith(i.href) || (i.href === "/dashboard/angebote" && path.startsWith("/dashboard/termine")));
  return (
    <>
      <nav aria-label="Gastgeber-Bereich" className="hidden lg:block">
        <ul className="space-y-1">
          {items.map((i) => (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active(i) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-4 py-2.5 font-medium ${active(i) ? "bg-forest text-white" : "text-ink hover:bg-sage"}`}
              >
                <i.icon className="size-5" strokeWidth={1.8} /> {i.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Gastgeber-Bereich" className="-mx-4 overflow-x-auto px-4 lg:hidden">
        <ul className="flex gap-2 pb-1">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} aria-current={active(i) ? "page" : undefined} className="chip whitespace-nowrap" data-active={active(i) || undefined}>
                <i.icon className="size-4" /> {i.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
