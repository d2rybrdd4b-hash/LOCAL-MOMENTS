"use client";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";

const KEY = "aoc_favorites";

export function readFavorites(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : [];
  } catch {
    return [];
  }
}

/**
 * Merkliste ohne Konto – nur lokal im Browser gespeichert. Für die Anzeige der Merkliste werden
 * die gemerkten Angebots-Kürzel abgefragt, aber nicht gespeichert.
 */
export function FavoriteButton({ slug, className = "" }: { slug: string; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readFavorites().includes(slug));
    sync();
    window.addEventListener("aoc-favorites", sync);
    return () => window.removeEventListener("aoc-favorites", sync);
  }, [slug]);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Von der Merkliste entfernen" : "Auf die Merkliste"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const list = readFavorites();
        const next = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
        localStorage.setItem(KEY, JSON.stringify(next));
        window.dispatchEvent(new Event("aoc-favorites"));
      }}
      className={`z-10 grid size-10 place-items-center rounded-full bg-ink/25 text-white backdrop-blur-sm transition hover:bg-ink/40 ${className}`}
    >
      <Heart className={`size-5 ${on ? "fill-white" : ""}`} strokeWidth={2} />
    </button>
  );
}
