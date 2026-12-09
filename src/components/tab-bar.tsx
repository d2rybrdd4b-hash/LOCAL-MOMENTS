"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { House, CalendarDays, MapPin, Ticket, UserRound } from "lucide-react";

/** Reduzierte mobile Navigation: Entdecken · Kalender · Karte · Reservierungen · Profil */
export function TabBar({ labels }: { labels: { discover: string; calendar: string; map: string; reservations: string; profile: string } }) {
  const path = usePathname();
  const sp = useSearchParams();
  const view = sp.get("view");
  const items = [
    { href: "/", label: labels.discover, icon: House, active: path === "/" || (path === "/erlebnisse" && !view) || path.startsWith("/treffen") },
    { href: "/erlebnisse?view=kalender", label: labels.calendar, icon: CalendarDays, active: path === "/erlebnisse" && view === "kalender" },
    { href: "/erlebnisse?view=karte", label: labels.map, icon: MapPin, active: path === "/erlebnisse" && view === "karte" },
    { href: "/konto#reservierungen", label: labels.reservations, icon: Ticket, active: false },
    { href: "/konto", label: labels.profile, icon: UserRound, active: path.startsWith("/konto") },
  ];
  return (
    <nav aria-label="Mobile Navigation" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={i.active ? "page" : undefined}
              className={`mx-1 my-1.5 flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11.5px] font-medium ${i.active ? "bg-sage text-forest" : "text-ink/75"}`}
            >
              <i.icon className={`size-[22px] ${i.active ? "fill-forest/15" : ""}`} strokeWidth={1.8} />
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
