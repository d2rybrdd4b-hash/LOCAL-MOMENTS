import Image from "next/image";
import { Coffee, Dices, Disc3, Footprints, Hammer, Sparkles, Users, Bike, Volleyball, type LucideIcon } from "lucide-react";

const MOTIFS: Record<string, { icon: LucideIcon; sky: [string, string]; sun: string }> = {
  drechseln: { icon: Hammer, sky: ["#e9dcc3", "#f6efe2"], sun: "#d9a066" },
  barista: { icon: Coffee, sky: ["#e2d2bc", "#f4ece0"], sun: "#c98d5a" },
  dj: { icon: Disc3, sky: ["#2c4a40", "#59734d"], sun: "#e8c27a" },
  mtb: { icon: Bike, sky: ["#cfdcc7", "#eef3ea"], sun: "#e9b46b" },
  brettspiel: { icon: Dices, sky: ["#dfe7da", "#f6f4ee"], sun: "#d59b62" },
  volleyball: { icon: Volleyball, sky: ["#cfe0e3", "#f1f5f1"], sun: "#efbf6a" },
  familie: { icon: Users, sky: ["#e6eedf", "#f8f5ec"], sun: "#eab56c" },
  spaziergang: { icon: Footprints, sky: ["#dbe6d6", "#f5f2ea"], sun: "#e7ac62" },
};

/** Stilisierte Illustration als Platzhalter, wenn (noch) kein eigenes Foto vorhanden ist. */
export function Illustration({ motif, className = "" }: { motif: string; className?: string }) {
  const m = MOTIFS[motif] ?? { icon: Sparkles, sky: ["#dfe7da", "#f7f5ef"] as [string, string], sun: "#e0b070" };
  const Icon = m.icon;
  const id = `g-${motif}`;
  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`} role="img" aria-label={`Illustration: ${motif}`}>
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={m.sky[0]} />
            <stop offset="1" stopColor={m.sky[1]} />
          </linearGradient>
        </defs>
        <rect width="400" height="240" fill={`url(#${id})`} />
        <circle cx="300" cy="78" r="30" fill={m.sun} opacity=".55" />
        <path d="M0 170 L60 110 L100 140 L160 80 L215 135 L260 100 L330 150 L400 105 L400 240 L0 240Z" fill="#8ea283" opacity=".45" />
        <path d="M0 200 L70 150 L130 185 L190 140 L250 180 L320 145 L400 185 L400 240 L0 240Z" fill="#59734d" opacity=".55" />
        <path d="M0 225 L90 195 L180 220 L270 198 L400 222 L400 240 L0 240Z" fill="#24473a" opacity=".75" />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="grid size-20 place-items-center rounded-full bg-paper/85 text-forest shadow-sm ring-1 ring-white/60 sm:size-24">
          <Icon className="size-10 sm:size-12" strokeWidth={1.4} />
        </span>
      </div>
    </div>
  );
}

export function OfferImage({
  image,
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority = false,
  className = "",
}: {
  image?: { path: string; alt: string; illustrative?: boolean } | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (!image) return <Illustration motif="default" className={className} />;
  if (image.path.startsWith("illustration:")) return <Illustration motif={image.path.slice(13)} className={className} />;
  return <Image src={image.path} alt={image.alt} fill sizes={sizes} priority={priority} unoptimized={image.path.startsWith("/media/")} className={`object-cover ${className}`} />;
}

export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  const initials = name
    .replace(/\(.*?\)/g, "")
    .split(/[\s–-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  if (src) {
    return <Image src={src} alt="" width={size} height={size} unoptimized={src.startsWith("/media/")} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-sage font-semibold text-forest ring-2 ring-paper"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials || "•"}
    </span>
  );
}
