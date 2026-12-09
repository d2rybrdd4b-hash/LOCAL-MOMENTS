import "server-only";

/**
 * Vorbereitete Schnittstelle für KI-Unterstützung (z. B. Textvorschläge für Beschreibungen
 * oder Social-Media-Texte). In Phase 1 bewusst NICHT aktiv: Es wird kein KI-Dienst aufgerufen
 * und es werden keine Daten an Dritte übertragen.
 *
 * Aktivierung später: Implementierung von TextAssistant (z. B. über die Claude API),
 * Freigabe im Datenschutzhinweis, Kennzeichnung KI-generierter Texte und Opt-in pro Gastgeber.
 */
export type TextSuggestionRequest = {
  purpose: "offer_description" | "social_post" | "translation_en";
  input: { title: string; facts: string[]; tone?: "sachlich" | "herzlich" };
};

export interface TextAssistant {
  readonly enabled: boolean;
  suggest(req: TextSuggestionRequest): Promise<string>;
}

class DisabledAssistant implements TextAssistant {
  readonly enabled = false;
  async suggest(): Promise<string> {
    throw new Error("KI-Unterstützung ist nicht aktiviert (siehe docs/ERWEITERUNGSPLAN.md).");
  }
}

export function getTextAssistant(): TextAssistant {
  return new DisabledAssistant();
}

/** Einfache, regelbasierte Textvorlage – ohne KI, aus echten Angebotsdaten. */
export function socialTemplate(d: { title: string; when: string | null; place: string; price: string; url: string }) {
  return [`${d.title}`, d.when ? `📅 ${d.when}` : null, `📍 ${d.place}`, `🎟 ${d.price}`, "", `Jetzt Platz reservieren: ${d.url}`, "#AllgäuOfflineClub #Allgäu"].filter((x) => x !== null).join("\n");
}
