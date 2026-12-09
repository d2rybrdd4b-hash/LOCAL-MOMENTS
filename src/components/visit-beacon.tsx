"use client";
import { useEffect } from "react";

/**
 * Personenfreie Herkunftsstatistik: Nur bei Ankunft von einer externen Seite wird der
 * Hostname der verweisenden Seite (bzw. utm_source) gezählt. Keine Cookies, kein Speicher,
 * keine IP-Speicherung – nur aggregierte Tageszähler.
 */
export function VisitBeacon() {
  useEffect(() => {
    try {
      const utm = new URLSearchParams(location.search).get("utm_source");
      const ref = document.referrer ? new URL(document.referrer).hostname : "";
      if (ref === location.hostname) return;
      const source = utm ? `utm:${utm}` : ref ? `ref:${ref}` : "direct";
      navigator.sendBeacon?.("/api/visit", JSON.stringify({ source }));
    } catch {
      /* ignorieren */
    }
  }, []);
  return null;
}
