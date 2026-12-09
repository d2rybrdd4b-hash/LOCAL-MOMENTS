# Designsystem

Grundlage sind die Referenz-Mockups: ruhig, naturnah, hochwertig, viel Weißraum, echte Fotos statt Illustrationen. Die Gestaltung ist eigenständig umgesetzt und kopiert kein geschütztes Design.

## Farben (`src/app/globals.css`, Tailwind-Tokens)

| Token | Wert | Verwendung |
| --- | --- | --- |
| `forest` | #24473A | Primärfarbe: Buttons, Navigation aktiv, Footer |
| `olive` | #59734D | Sekundär: Icons, Akzente, Erfolgsstatus |
| `sage` | #DFE7DA | Flächen: Chips aktiv, Hover, Kartenhintergrund |
| `cream` | #F7F5EF | Seitenhintergrund |
| `sand` | #E5D9C5 | Warme Akzentflächen, Hinweise |
| `ink` | #222A25 | Text |
| `muted` | #5B655E | Sekundärtext (Kontrast ≥ 4.5:1 auf cream) |
| `amber`, `good`, `danger` (+ `-bg`) | – | Status: wenige Plätze, bestätigt, Fehler/abgesagt |

## Typografie

- **Überschriften:** Source Serif 4 (variabel, optische Größen). Eingebunden über die Klasse `font-display` bzw. h1–h3.
- **Fließtext/UI:** Figtree (variabel), 16 px Basis, für Mobilgeräte großzügige Zeilenhöhe.
- Beide Schriften sind selbst gehostet (`@fontsource`), es gibt keine externen Abrufe.
- Teilen-Karten (OG/Instagram) nutzen Inter + DejaVu Serif, weil die Bildgenerierung statische Schriftdateien braucht (Lizenzen in `src/assets/fonts/LIZENZEN.md`).

## Komponenten-Utilities (`globals.css`)

`btn`, `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-light`, `btn-danger`, `btn-sm` · `field`, `label`, `hint` · `card` · `chip` (aktiv über `data-active` / `aria-pressed`) · `container-page`.

React-Komponenten:
- `ActionForm`, `SubmitButton` und `FieldError` für Formulare mit Doppelklick-Schutz und Feldfehlern.
- `StatusBadge`, `ExecBadge`, `CapacityBar`, `StatCard` (Dashboard).
- `MonthCalendar`, `OfferWizard`-Schritte, `BookingWidget`, `RegionMap`.

## Regeln

- **Mobil zuerst:** Tippziele mindestens 44 px, auf Mobilgeräten Tab-Leiste unten, Reservierung als festes Element unten.
- **Ehrliche Zustände:**
  - Leere Listen zeigen einen Leerzustand mit nächstem Schritt, nie erfundene Inhalte.
  - „Wenige Plätze“ erscheint nur bei echter Knappheit (≤ 3 oder ≤ 25 % frei).
  - Es gibt keine Countdown-Timer und keine Hinweise wie „X Personen sehen sich das gerade an“.
- **Kennzeichnung:**
  - Demo-Inhalte tragen das Badge „Demo“.
  - Platzhalterfotos sind als „Beispielbild“ markiert.
  - Bei bezahlten Angeboten steht der Zahlungshinweis direkt beim Preis.
- **Barrierefreiheit:**
  - Semantische Überschriften, `aria-*` an Tabs, Steppern und Zählern.
  - Sichtbarer Fokus-Ring.
  - Farbe ist nie die einzige Information; Status hat immer Text.
- **Ton:** Du-Form, warm, klar und ohne Marketing-Superlative.
