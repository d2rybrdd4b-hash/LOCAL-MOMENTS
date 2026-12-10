# Local Moments

Plattform für **echte lokale Erlebnisse** – Start im Allgäu, gebaut für weitere Regionen und Länder: kostenlose Gemeinschaftstreffen und bezahlte Erlebnisse lokaler Gastgeber – finden, reservieren, hingehen.

**Phase 1 (dieser Stand): keine Onlinezahlung, keine Provision, keine Gebühren.**
Bei bezahlten Angeboten steht überall: *„Die Bezahlung erfolgt direkt beim Veranstalter. Über diese Plattform wird keine Zahlung abgewickelt.“* Eine Reservierung ist keine Zahlungsbestätigung.

## Demo-App zum Vorführen

Im Ordner [`demo/`](demo/) liegt eine eigenständige Demo-App (ohne Server), die automatisch über **GitHub Pages** online gestellt wird. Ideal, um Hotels, Handwerksbetrieben und Kursanbietern das Konzept am Handy zu zeigen. Details: [demo/README.md](demo/README.md).

| Dokument | Inhalt |
| --- | --- |
| [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md) | Architektur, Datenmodell, Buchungslogik, Sicherheit, Rollen |
| [docs/SETUP.md](docs/SETUP.md) | Installation, Datenbank, E-Mail, Hosting, Cron, Backups, Livegang-Checkliste |
| [docs/DESIGNSYSTEM.md](docs/DESIGNSYSTEM.md) | Farben, Schriften, Komponenten, Tonalität |
| [docs/KOSTEN.md](docs/KOSTEN.md) | Laufende Kosten pro Monat (realistische Spannen) |
| [docs/OFFENE-ENTSCHEIDUNGEN.md](docs/OFFENE-ENTSCHEIDUNGEN.md) | Was du entscheiden bzw. rechtlich prüfen lassen musst |
| [docs/ERWEITERUNGSPLAN.md](docs/ERWEITERUNGSPLAN.md) | Zahlungen, Provision, Mitgliedschaften, KI, Karten – später |

## Schnellstart (lokal)

Voraussetzungen: Node.js ≥ 20.9, PostgreSQL ≥ 14.

```bash
npm install
cp .env.example .env            # DATABASE_URL usw. anpassen
npm run db:migrate              # Tabellen anlegen
npm run db:seed                 # Basisdaten: Region Allgäu, Orte, Kategorien
npm run db:seed:demo            # optional: 12 Demo-Angebote + Testkonten (alle als DEMO markiert)
npm run dev                     # http://localhost:3000
```

### Testkonten (nur mit Demo-Daten)

Passwort für alle: `Demo-Allgaeu-2026`

| Rolle | E-Mail |
| --- | --- |
| Admin | admin@demo.example.org |
| Gastgeber (freigegeben) | johannes@demo.example.org, stefanie@demo.example.org |
| Gastgeber (in Prüfung) | neu@demo.example.org |
| Teilnehmer | teilnehmer@demo.example.org |
| Treffen-Organisatorin | mia@demo.example.org |

Demo-Daten entfernen: `npm run db:demo:remove` oder im Admin unter *Demo-Daten* (Bestätigung durch Eintippen von `DEMO ENTFERNEN`).

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` / `build` / `start` | Entwicklung / Produktions-Build / Produktionsserver |
| `npm run lint`, `npm run typecheck` | ESLint, TypeScript |
| `npm test` | Unit- und Integrationstests (Vitest, eigene DB `aoc_test`) |
| `npm run test:e2e` | Browser-Kernablauf (Playwright) gegen laufende App |
| `npm run cron` | Fristen verarbeiten (siehe SETUP → Aufgabenplaner) |
| `npm run db:generate` | Migration aus geändertem Schema erzeugen |

## Tests

- **Unit** (`tests/unit`): Zeitzonen inkl. Sommer-/Winterzeit, wiederkehrende Termine, Geldbeträge, Verfügbarkeits-Status, Filter-URLs.
- **Integration** (`tests/integration`, echte PostgreSQL-Datenbank): keine Überbuchung bei parallelen Reservierungen, Halte-Plätze laufen ab, Doppelklick-Schutz (Idempotenz), Preis-Snapshot, Mindestteilnehmer → automatische Bestätigung/Absage, Stornolinks, Treffen nur mit verifiziertem Konto.
- **E2E** (`tests/e2e/run.mjs`): Gastgeber registriert sich → bestätigt E-Mail → Profil + Nachweise → Admin prüft und gibt frei → Gastgeber legt Erlebnis + Termin an → Veröffentlichung nur nach Freigabe → Gast reserviert ohne Konto → bestätigt per Link → Gastgeber sieht Reservierung. E-Mail-Links werden aus dem Postausgang (Tabelle `notifications`) gelesen, nicht simuliert. Der Lauf legt Testkonten `e2e-*@example.org` in der angegebenen Datenbank an – nur gegen Entwicklungs-/Testdatenbanken ausführen.

Für `npm test` wird eine separate Datenbank `aoc_test` erwartet (`TEST_DATABASE_URL`, Standard `postgres://aoc:aoc@localhost:5432/aoc_test`).

## Was ist echt, was ist Demo, was fehlt?

**Funktioniert vollständig:** Suche (Liste/Karte/Kalender, Filter bleiben erhalten), Reservierung mit E-Mail-Bestätigung, Halte-Plätzen, Überbuchungsschutz und Stornolink, Mindestteilnehmer-Logik, Gastgeber-Registrierung (4 Schritte) mit geschützten Nachweisen, Angebots-Assistent (5 Schritte), Termine inkl. Wiederholung, Gastgeber-Dashboard, Teilnehmerliste (CSV/Druck), Adminbereich (Prüfung, Meldungen, Kategorien, Orte, Partner, Startseite, Benutzer, E-Mail-Protokoll, Audit-Log), Partner-QR-Codes und Aushänge, Teilen-Karten aus echten Daten, Merkliste, Newsletter mit Double-Opt-in, DE/EN-Oberfläche, SEO (Metadaten, Sitemap, schema.org Event).

**Nur Demo:** Die 12 Beispielangebote, Gastgeber und Fotos. Alle tragen ein sichtbares „Demo“-Kennzeichen, sind von Sitemap/Indexierung ausgeschlossen und mit einem Klick entfernbar.

**Bewusst noch nicht umgesetzt (klar gekennzeichnet):**
- Onlinezahlung, Provision, Gutscheine (→ Erweiterungsplan)
- KI-Texthilfe: Schnittstelle vorbereitet (`src/lib/ai.ts`), aber deaktiviert – es wird nichts generiert
- Echte Kartenkacheln: Phase 1 zeigt eine schematische Regionalkarte ohne Drittanbieter
- Englische Übersetzung der Angebots-*Inhalte* (Oberfläche ist DE/EN, Inhalte so wie vom Gastgeber eingegeben)
- Rechtstexte sind **Entwürfe** und als solche markiert – vor Livegang anwaltlich prüfen lassen

**Ohne externe Einrichtung nicht aktiv:** E-Mail-Versand (ohne `SMTP_HOST` werden Mails nur protokolliert und im Admin als „nur protokolliert“ angezeigt – nie als „versendet“), Aufgabenplaner (Cron), Hosting/Domain.

## Projektstruktur

```
src/
  app/(site)/        Seiten (öffentlich, Konto, Dashboard, Admin)
  app/(print)/       Druckansichten (Partner-Aushang A4)
  app/api/           QR, Teilen-Karten, CSV-Export, Cron, Dokumente (nur Admin)
  actions/           Server Actions (alle Schreibvorgänge, mit Rechteprüfung)
  lib/               Fachlogik: booking, availability, schedule, time, storage, mail, …
  db/                Drizzle-Schema, Migration, Seeds
  components/        UI-Komponenten
drizzle/             SQL-Migrationen
tests/               unit, integration, e2e
docs/                Dokumentation
```
