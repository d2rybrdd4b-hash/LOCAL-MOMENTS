"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { X } from "lucide-react";

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  href: string;
  sub: string; // z. B. "Do, 11. Dez. · 49 €"
  free: boolean;
};

type Bounds = { south: number; west: number; north: number; east: number };

/**
 * Schematische Regionalkarte ohne externen Kartendienst (keine Kosten, keine Drittanbieter-Requests).
 * Zeigt ausschließlich die öffentlichen Treffpunkte freigegebener Angebote.
 * Für eine echte Kachelkarte kann später MapLibre ergänzt werden (siehe docs/ARCHITEKTUR.md).
 */
export function RegionMap({
  bounds,
  markers,
  places,
  center,
  radiusKm,
  height = 520,
  compact = false,
}: {
  bounds: Bounds;
  markers: MapMarker[];
  places: { name: string; lat: number; lng: number; slug: string }[];
  center?: { lat: number; lng: number; label: string } | null;
  radiusKm?: number;
  height?: number;
  compact?: boolean;
}) {
  const W = 1000;
  const midLat = (bounds.north + bounds.south) / 2;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const H = Math.round((W * (bounds.north - bounds.south)) / ((bounds.east - bounds.west) * kx));
  const px = (lat: number, lng: number) => ({
    x: ((lng - bounds.west) / (bounds.east - bounds.west)) * W,
    y: ((bounds.north - lat) / (bounds.north - bounds.south)) * H,
  });
  const kmToPx = W / ((bounds.east - bounds.west) * 111.32 * kx);

  // Marker am selben Ort bündeln
  const groups = useMemo(() => {
    const g = new Map<string, MapMarker[]>();
    for (const m of markers) {
      const key = `${m.lat.toFixed(2)}:${m.lng.toFixed(2)}`;
      g.set(key, [...(g.get(key) ?? []), m]);
    }
    return [...g.entries()].map(([key, list]) => ({ key, list, ...px(list[0].lat, list[0].lng) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers]);
  const [open, setOpen] = useState<string | null>(null);
  const active = groups.find((g) => g.key === open);

  const lake = (lat: number, lng: number, rx: number, ry: number, rot = 0) => {
    const p = px(lat, lng);
    return <ellipse cx={p.x} cy={p.y} rx={rx} ry={ry} transform={`rotate(${rot} ${p.x} ${p.y})`} fill="#a9c6cf" opacity=".85" />;
  };

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-[#e6ecdf]" style={{ aspectRatio: `${W} / ${H}`, width: compact ? "100%" : `min(100%, ${Math.round((height * W) / H)}px)`, marginInline: "auto" }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Schematische Karte der Region mit Veranstaltungsorten">
        <defs>
          <pattern id="contour" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M0 30 Q 15 18 30 30 T 60 30" fill="none" stroke="#cfd9c6" strokeWidth="1.2" />
          </pattern>
          <linearGradient id="alps" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dfe7da" stopOpacity="0" />
            <stop offset="1" stopColor="#b9c8ae" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#contour)" />
        {/* Alpenrand im Süden */}
        <path
          d={`M0 ${H * 0.78} L60 ${H * 0.7} L120 ${H * 0.8} L200 ${H * 0.66} L270 ${H * 0.79} L350 ${H * 0.68} L430 ${H * 0.8} L520 ${H * 0.7} L600 ${H * 0.82} L690 ${H * 0.69} L770 ${H * 0.8} L860 ${H * 0.7} L940 ${H * 0.79} L1000 ${H * 0.72} L1000 ${H} L0 ${H} Z`}
          fill="url(#alps)"
        />
        {lake(47.605, 10.715, 26, 52, 20)}
        {lake(47.565, 10.765, 9, 7)}
        {lake(47.554, 10.157, 30, 9, -10)}
        {lake(47.645, 10.665, 10, 8)}
        {lake(47.737, 10.28, 7, 5)}
        {/* Flüsse (stilisiert) */}
        <path d={(() => { const a = px(47.42, 10.75), b = px(47.6, 10.7), c = px(47.85, 10.85), d = px(48.03, 10.9); return `M${a.x} ${a.y} Q ${b.x} ${b.y} ${c.x} ${c.y} T ${d.x} ${d.y}`; })()} stroke="#a9c6cf" strokeWidth="4" fill="none" />
        <path d={(() => { const a = px(47.4, 10.28), b = px(47.6, 10.25), c = px(47.8, 10.32), d = px(48.03, 10.15); return `M${a.x} ${a.y} Q ${b.x} ${b.y} ${c.x} ${c.y} T ${d.x} ${d.y}`; })()} stroke="#a9c6cf" strokeWidth="4" fill="none" />
        {center && radiusKm && (
          <circle {...(() => { const p = px(center.lat, center.lng); return { cx: p.x, cy: p.y }; })()} r={radiusKm * kmToPx} fill="#24473a" fillOpacity=".07" stroke="#24473a" strokeOpacity=".35" strokeDasharray="6 6" />
        )}
        {places.map((p) => {
          const q = px(p.lat, p.lng);
          return (
            <g key={p.slug} className="pointer-events-none">
              <circle cx={q.x} cy={q.y} r="3.5" fill="#59734d" />
              <text x={q.x + 7} y={q.y + 5} fontSize="17" fill="#3c4a40" fontFamily="var(--font-sans)" fontWeight="500" paintOrder="stroke" stroke="#e6ecdf" strokeWidth="4">
                {p.name}
              </text>
            </g>
          );
        })}
        {center && (() => {
          const p = px(center.lat, center.lng);
          return (
            <g>
              <circle cx={p.x} cy={p.y} r="22" fill="#24473a" opacity=".18" />
              <circle cx={p.x} cy={p.y} r="9" fill="#fff" stroke="#24473a" strokeWidth="4" />
            </g>
          );
        })()}
      </svg>
      {/* Marker als echte Buttons (Tastatur & Screenreader) */}
      {groups.map((g) => (
        <button
          key={g.key}
          type="button"
          onClick={() => setOpen(open === g.key ? null : g.key)}
          aria-label={`${g.list.length} Termin(e): ${g.list[0].title}`}
          className="absolute -translate-x-1/2 -translate-y-full"
          style={{ left: `${(g.x / W) * 100}%`, top: `${(g.y / H) * 100}%` }}
        >
          <span className={`relative grid size-9 place-items-center rounded-full rounded-br-none rotate-45 shadow-md ring-2 ring-white ${g.list.every((m) => m.free) ? "bg-olive" : "bg-forest"} ${open === g.key ? "scale-110" : ""}`}>
            <span className="-rotate-45 text-xs font-bold text-white">{g.list.length}</span>
          </span>
        </button>
      ))}
      {active && (
        <div className="absolute inset-x-3 bottom-3 z-10 max-h-[60%] overflow-y-auto rounded-2xl bg-paper p-3 shadow-[var(--shadow-float)] sm:inset-x-auto sm:right-3 sm:w-96">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-sm font-semibold text-muted">{active.list.length} Termin(e) an diesem Ort</span>
            <button onClick={() => setOpen(null)} className="grid size-8 place-items-center rounded-lg hover:bg-sage" aria-label="Schließen">
              <X className="size-4" />
            </button>
          </div>
          <ul className="divide-y divide-line">
            {active.list.map((m) => (
              <li key={m.id}>
                <Link href={m.href} className="block rounded-lg px-2 py-2.5 hover:bg-sage/50">
                  <span className="block font-semibold">{m.title}</span>
                  <span className="text-sm text-muted">{m.sub}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="absolute top-2 left-3 rounded bg-paper/80 px-2 py-0.5 text-[11px] text-muted">Schematische Karte · nur öffentliche Treffpunkte</p>
    </div>
  );
}
