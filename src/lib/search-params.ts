/**
 * Such-/Filterparameter: leben vollständig in der URL, damit sie beim Wechsel zwischen
 * Liste, Karte und Kalender erhalten bleiben und Links teilbar sind.
 * Rein funktional – auf Server und Client nutzbar.
 */
export type Filters = {
  q?: string;
  ort?: string; // place slug
  lat?: number;
  lng?: number;
  radius?: number;
  datum?: string; // heute | morgen | wochenende | woche | YYYY-MM-DD
  kat?: string;
  preis?: "kostenlos" | "kostenpflichtig";
  maxpreis?: number;
  personen?: number;
  frei?: boolean;
  bestaetigt?: boolean;
  sprache?: string;
  art?: "indoor" | "outdoor";
  familie?: boolean;
  regen?: boolean;
  typ?: "treffen" | "erlebnis";
  view?: "liste" | "karte" | "kalender";
  woche?: string; // Kalender: Startdatum der angezeigten Woche
};

export const RADII = [5, 10, 25, 50, 100] as const;

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v: string | undefined) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : undefined);
const dateRe = /^\d{4}-\d{2}-\d{2}$/;

export function parseFilters(sp: SP): Filters {
  const f: Filters = {};
  const q = one(sp.q)?.trim();
  if (q) f.q = q.slice(0, 80);
  const ort = one(sp.ort);
  if (ort && /^[a-z0-9-]{2,60}$/.test(ort)) f.ort = ort;
  const lat = num(one(sp.lat));
  const lng = num(one(sp.lng));
  if (lat !== undefined && lng !== undefined && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    f.lat = Math.round(lat * 1000) / 1000; // auf ~100 m gerundet – keine exakten Standorte in URLs
    f.lng = Math.round(lng * 1000) / 1000;
  }
  const r = num(one(sp.radius));
  if (r && (RADII as readonly number[]).includes(r)) f.radius = r;
  const d = one(sp.datum);
  if (d && (["heute", "morgen", "wochenende", "woche"].includes(d) || dateRe.test(d))) f.datum = d;
  const kat = one(sp.kat);
  if (kat && /^[a-z0-9-]{2,60}$/.test(kat)) f.kat = kat;
  const preis = one(sp.preis);
  if (preis === "kostenlos" || preis === "kostenpflichtig") f.preis = preis;
  const mp = num(one(sp.maxpreis));
  if (mp !== undefined && mp >= 0 && mp <= 10000) f.maxpreis = mp;
  const p = num(one(sp.personen));
  if (p && p >= 1 && p <= 20) f.personen = Math.floor(p);
  if (one(sp.frei) === "1") f.frei = true;
  if (one(sp.bestaetigt) === "1") f.bestaetigt = true;
  const s = one(sp.sprache);
  if (s && /^[a-z]{2}$/.test(s)) f.sprache = s;
  const art = one(sp.art);
  if (art === "indoor" || art === "outdoor") f.art = art;
  if (one(sp.familie) === "1") f.familie = true;
  if (one(sp.regen) === "1") f.regen = true;
  const typ = one(sp.typ);
  if (typ === "treffen" || typ === "erlebnis") f.typ = typ;
  const view = one(sp.view);
  if (view === "liste" || view === "karte" || view === "kalender") f.view = view;
  const w = one(sp.woche);
  if (w && dateRe.test(w)) f.woche = w;
  return f;
}

export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams();
  const set = (k: string, v: unknown) => {
    if (v === undefined || v === null || v === "" || v === false) return;
    p.set(k, v === true ? "1" : String(v));
  };
  set("q", f.q);
  set("ort", f.ort);
  set("lat", f.lat);
  set("lng", f.lng);
  set("radius", f.radius);
  set("datum", f.datum);
  set("kat", f.kat);
  set("preis", f.preis);
  set("maxpreis", f.maxpreis);
  set("personen", f.personen);
  set("frei", f.frei);
  set("bestaetigt", f.bestaetigt);
  set("sprache", f.sprache);
  set("art", f.art);
  set("familie", f.familie);
  set("regen", f.regen);
  set("typ", f.typ);
  set("view", f.view);
  set("woche", f.woche);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Neue URL mit geänderten Filtern (undefined entfernt einen Filter). */
export function withFilters(base: string, f: Filters, patch: Partial<Record<keyof Filters, unknown>>): string {
  const next = { ...f, ...patch } as Filters;
  for (const [k, v] of Object.entries(patch)) if (v === undefined) delete (next as Record<string, unknown>)[k];
  return base + filtersToQuery(next);
}

export function activeFilterCount(f: Filters): number {
  const ignore = new Set(["view", "woche"]);
  return Object.entries(f).filter(([k, v]) => !ignore.has(k) && v !== undefined).length;
}

/** Entfernung zweier Koordinaten in km (Haversine). */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
