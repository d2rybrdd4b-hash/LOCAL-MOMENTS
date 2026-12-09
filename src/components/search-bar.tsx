"use client";
import { CalendarDays, LayoutGrid, LocateFixed, MapPin, Search, Users, Euro } from "lucide-react";
import { useState } from "react";

export type SearchBarLabels = {
  place: string;
  placeAll: string;
  radius: string;
  date: string;
  category: string;
  allCategories: string;
  guests: string;
  price: string;
  priceAll: string;
  priceFree: string;
  pricePaid: string;
  submit: string;
  useLocation: string;
  locating: string;
  locationDenied: string;
  myLocation: string;
};

type Init = { wo?: string; radius?: number; datum?: string; kat?: string; personen?: number; preis?: string; lat?: number; lng?: number };

export function SearchBar({
  labels,
  categories,
  places,
  initial = {},
  variant = "hero",
  action = "/erlebnisse",
  hidden = {},
}: {
  labels: SearchBarLabels;
  categories: { slug: string; name: string }[];
  places: { name: string; plz: string[] }[];
  initial?: Init;
  variant?: "hero" | "compact";
  action?: string;
  hidden?: Record<string, string | undefined>;
}) {
  const [wo, setWo] = useState(initial.wo ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(initial.lat !== undefined && initial.lng !== undefined ? { lat: initial.lat, lng: initial.lng } : null);
  const [status, setStatus] = useState<string | null>(null);

  const locate = () => {
    if (!navigator.geolocation) return setStatus(labels.locationDenied);
    setStatus(labels.locating);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: Math.round(p.coords.latitude * 1000) / 1000, lng: Math.round(p.coords.longitude * 1000) / 1000 });
        setWo("");
        setStatus(null);
      },
      () => setStatus(labels.locationDenied),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  };

  const cell = "flex min-w-0 items-center gap-3 rounded-xl px-3 py-2 lg:rounded-none lg:px-4";
  const lbl = "block text-[13px] font-semibold text-ink";
  const input = "w-full min-w-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted";
  const icon = "size-5 shrink-0 text-olive";
  const field = variant === "hero" ? "border border-line bg-paper lg:border-0 lg:bg-transparent" : "border border-line bg-paper lg:border-0 lg:bg-transparent";

  return (
    <form
      action={action}
      method="get"
      role="search"
      className={`grid gap-2 rounded-2xl bg-paper p-3 shadow-[var(--shadow-float)] lg:grid-cols-[1.5fr_1fr_1fr_.8fr_.9fr_auto] lg:items-center lg:gap-0 lg:divide-x lg:divide-line lg:p-2 ${variant === "compact" ? "lg:shadow-[var(--shadow-card)]" : ""}`}
    >
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <div className={`${cell} ${field}`}>
        <MapPin className={icon} />
        <div className="min-w-0 flex-1">
          <label htmlFor="sb-wo" className={lbl}>
            {labels.place}
          </label>
          <div className="flex items-center gap-1">
            <input
              id="sb-wo"
              name={coords ? undefined : "wo"}
              list="sb-places"
              value={coords ? labels.myLocation : wo}
              readOnly={!!coords}
              onChange={(e) => setWo(e.target.value)}
              onFocus={() => coords && (setCoords(null), setWo(""))}
              placeholder={labels.placeAll}
              autoComplete="off"
              className={input}
            />
            <datalist id="sb-places">
              {places.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.plz.join(", ")}
                </option>
              ))}
            </datalist>
            <select name="radius" defaultValue={String(initial.radius ?? 25)} aria-label={labels.radius} className="rounded-md bg-sage/60 px-1.5 py-0.5 text-[13px] font-medium text-forest outline-none">
              {[5, 10, 25, 50, 100].map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
            <button type="button" onClick={locate} title={labels.useLocation} aria-label={labels.useLocation} className="grid size-8 shrink-0 place-items-center rounded-md text-forest hover:bg-sage/60">
              <LocateFixed className="size-4" />
            </button>
          </div>
          {coords && (
            <>
              <input type="hidden" name="lat" value={coords.lat} />
              <input type="hidden" name="lng" value={coords.lng} />
            </>
          )}
          {status && <p className="mt-0.5 text-[12px] text-amber" role="status">{status}</p>}
        </div>
      </div>
      <div className={`${cell} ${field}`}>
        <CalendarDays className={icon} />
        <div className="min-w-0 flex-1">
          <label htmlFor="sb-datum" className={lbl}>
            {labels.date}
          </label>
          <input id="sb-datum" type="date" name="datum" defaultValue={initial.datum && /^\d/.test(initial.datum) ? initial.datum : ""} className={input} />
        </div>
      </div>
      <div className={`${cell} ${field}`}>
        <LayoutGrid className={icon} />
        <div className="min-w-0 flex-1">
          <label htmlFor="sb-kat" className={lbl}>
            {labels.category}
          </label>
          <select id="sb-kat" name="kat" defaultValue={initial.kat ?? ""} className={`${input} appearance-none`}>
            <option value="">{labels.allCategories}</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className={`${cell} ${field}`}>
        <Users className={icon} />
        <div className="min-w-0 flex-1">
          <label htmlFor="sb-personen" className={lbl}>
            {labels.guests}
          </label>
          <select id="sb-personen" name="personen" defaultValue={String(initial.personen ?? "")} className={`${input} appearance-none`}>
            <option value="">–</option>
            {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className={`${cell} ${field}`}>
        <Euro className={icon} />
        <div className="min-w-0 flex-1">
          <label htmlFor="sb-preis" className={lbl}>
            {labels.price}
          </label>
          <select id="sb-preis" name="preis" defaultValue={initial.preis ?? ""} className={`${input} appearance-none`}>
            <option value="">{labels.priceAll}</option>
            <option value="kostenlos">{labels.priceFree}</option>
            <option value="kostenpflichtig">{labels.pricePaid}</option>
          </select>
        </div>
      </div>
      <div className="pt-1 lg:!border-0 lg:pt-0 lg:pl-2">
        <button type="submit" className="btn-primary w-full lg:w-auto lg:px-6">
          <Search className="size-5" />
          {labels.submit}
        </button>
      </div>
    </form>
  );
}
