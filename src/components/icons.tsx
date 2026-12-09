import {
  Baby,
  Bike,
  BookOpen,
  Coffee,
  Dices,
  Disc3,
  Flower2,
  Footprints,
  Hammer,
  Mountain,
  Music,
  Palette,
  Sparkles,
  Trees,
  Users,
  Utensils,
  Volleyball,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { brand } from "@/config/brand";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  mountain: Mountain,
  bike: Bike,
  utensils: Utensils,
  wine: Wine,
  hammer: Hammer,
  palette: Palette,
  music: Music,
  baby: Baby,
  trees: Trees,
  dices: Dices,
  flower: Flower2,
  book: BookOpen,
  sparkles: Sparkles,
  coffee: Coffee,
  disc: Disc3,
  volleyball: Volleyball,
  users: Users,
  footprints: Footprints,
};
export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICONS);

export function CategoryIcon({ name, className = "size-4", strokeWidth = 1.8 }: { name: string; className?: string; strokeWidth?: number }) {
  const I = CATEGORY_ICONS[name] ?? Sparkles;
  return <I className={className} strokeWidth={strokeWidth} aria-hidden />;
}

export function iconFor(name: string): LucideIcon {
  return CATEGORY_ICONS[name] ?? Sparkles;
}

/** Bildmarke: zwei Bergspitzen in einer Linie (eigenständig gezeichnet). */
export function LogoMark({ className = "h-7 w-auto", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 64 28" className={className} aria-hidden fill="none">
      <path d="M2 26 L20 6 L28 15 L36 4 L62 26" stroke={color} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M15 12 L20 6 L24 11 M33 8 L36 4 L41 10" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${light ? "text-white" : "text-forest"}`}>
      <LogoMark className="h-7 w-auto shrink-0 sm:h-8" />
      <span className={`font-display font-bold tracking-tight ${light ? "text-white" : "text-ink"} ${compact ? "text-lg" : "text-[19px] sm:text-[22px]"}`}>
        {brand.name}
      </span>
    </span>
  );
}
