/**
 * Zentrale Marken- und Regionskonfiguration.
 * Für eine neue Marke/Region nur diese Datei (und die Regionen-Tabelle) anpassen.
 */
export const brand = {
  name: "Allgäu Offline Club",
  shortName: "Offline Club",
  claim: { de: "Das echte Leben wartet draußen.", en: "Real life is waiting outside." },
  slogans: {
    de: ["Einfach raus. Gemeinsam erleben.", "Echte Erlebnisse. Neue Kontakte.", "Entdecke, was vor deiner Haustür passiert."],
    en: ["Just get out. Experience it together.", "Real experiences. New connections.", "Discover what's happening on your doorstep."],
  },
  defaultRegionSlug: "allgaeu",
  defaultLocale: "de" as const,
  locales: ["de", "en"] as const,
  // Betreiberangaben – PFLICHT vor dem Livebetrieb ausfüllen (Impressum)
  operator: {
    name: "[Name des Betreibers]",
    street: "[Straße Hausnummer]",
    city: "[PLZ Ort]",
    email: "[kontakt@ihre-domain.de]",
    phone: "[Telefon]",
    vatId: "[USt-IdNr., falls vorhanden]",
    responsible: "[Verantwortlich i. S. d. § 18 Abs. 2 MStV]",
  },
  // Reservierung: Wie lange Plätze bei unbestätigter E-Mail gehalten werden
  reservationHoldMinutes: 30,
  maxSeatsPerReservation: 10,
};

export type Locale = (typeof brand.locales)[number];

export function appUrl(path = ""): string {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return base + path;
}
