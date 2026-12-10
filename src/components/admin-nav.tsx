"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FileText, Flag, FolderTree, Handshake, Home, Mail, MapPin, Mountain, ScrollText, ShieldCheck, Trash2, Users } from "lucide-react";

const ITEMS = [
  { href: "/admin", label: "Übersicht", icon: BarChart3, exact: true },
  { href: "/admin/gastgeber", label: "Gastgeber prüfen", icon: ShieldCheck, badge: "hosts" },
  { href: "/admin/angebote", label: "Angebote prüfen", icon: Mountain, badge: "offers" },
  { href: "/admin/meldungen", label: "Meldungen", icon: Flag, badge: "reports" },
  { href: "/admin/kategorien", label: "Kategorien", icon: FolderTree, admin: true },
  { href: "/admin/orte", label: "Orte & Regionen", icon: MapPin, admin: true },
  { href: "/admin/partner", label: "Partner", icon: Handshake, admin: true },
  { href: "/admin/startseite", label: "Startseite", icon: Home, admin: true },
  { href: "/admin/rechtstexte", label: "Rechtstexte", icon: FileText, admin: true },
  { href: "/admin/benutzer", label: "Benutzer", icon: Users, admin: true },
  { href: "/admin/emails", label: "E-Mail-Versand", icon: Mail, admin: true },
  { href: "/admin/protokoll", label: "Protokoll", icon: ScrollText, admin: true },
  { href: "/admin/demo", label: "Demo-Daten", icon: Trash2, admin: true },
];

export function AdminNav({ isAdmin, counts }: { isAdmin: boolean; counts: Record<string, number> }) {
  const path = usePathname();
  const items = ITEMS.filter((i) => !i.admin || isAdmin);
  const active = (i: (typeof ITEMS)[number]) => (i.exact ? path === i.href : path.startsWith(i.href));
  const badge = (i: (typeof ITEMS)[number]) =>
    i.badge && counts[i.badge] ? <span className="ml-auto rounded-full bg-amber px-2 text-xs font-bold text-white">{counts[i.badge]}</span> : null;
  return (
    <>
      <nav aria-label="Verwaltung" className="hidden lg:block">
        <ul className="space-y-0.5">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} aria-current={active(i) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-[15px] font-medium ${active(i) ? "bg-forest text-white" : "hover:bg-sage"}`}>
                <i.icon className="size-[18px]" strokeWidth={1.8} /> {i.label} {badge(i)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Verwaltung" className="-mx-4 overflow-x-auto px-4 lg:hidden">
        <ul className="flex gap-2 pb-1">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className="chip" data-active={active(i) || undefined}>
                <i.icon className="size-4" /> {i.label} {badge(i)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
