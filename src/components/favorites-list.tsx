"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import { FavoriteButton, readFavorites } from "./favorite-button";
import { OfferImage } from "./media";

type Item = { slug: string; title: string; image: { path: string; alt: string; illustrative?: boolean } | null; place: string; next: string | null; price: string; demo: boolean };

export function FavoritesList() {
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => {
    const load = () => {
      const slugs = readFavorites();
      if (!slugs.length) return setItems([]);
      fetch("/api/merkliste", { method: "POST", body: JSON.stringify({ slugs }) })
        .then((r) => r.json())
        .then((d) => setItems(d.items ?? []))
        .catch(() => setItems([]));
    };
    load();
    window.addEventListener("aoc-favorites", load);
    return () => window.removeEventListener("aoc-favorites", load);
  }, []);
  if (items === null) return <p className="text-muted">Lade Merkliste …</p>;
  if (!items.length)
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-sage-dark bg-paper/60 px-6 py-10 text-center">
        <p className="font-display text-xl font-bold">Deine Merkliste ist leer</p>
        <p className="mt-1 text-muted">Tippe auf das Herz bei einem Erlebnis, um es dir zu merken. Die Liste wird nur in diesem Browser gespeichert.</p>
        <Link href="/erlebnisse" className="btn btn-primary mt-5">Erlebnisse entdecken</Link>
      </div>
    );
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i) => (
        <li key={i.slug} className="card relative overflow-hidden">
          <Link href={`/erlebnis/${i.slug}`} className="block">
            <div className="relative aspect-[16/10] bg-sage"><OfferImage image={i.image} sizes="400px" />{i.demo && <span className="absolute bottom-2 left-2 rounded bg-ink/70 px-1.5 text-[11px] font-semibold text-white">DEMO</span>}</div>
            <div className="p-4">
              <p className="font-display text-xl font-bold">{i.title}</p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><CalendarDays className="size-4" /> {i.next ?? "Derzeit kein Termin"}</p>
              <p className="flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4" /> {i.place} · {i.price}</p>
            </div>
          </Link>
          <FavoriteButton slug={i.slug} className="absolute top-3 right-3" />
        </li>
      ))}
    </ul>
  );
}
