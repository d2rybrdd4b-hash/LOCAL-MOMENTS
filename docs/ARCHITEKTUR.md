# Architektur

Ziel: eine Plattform, die **eine Person in Teilzeit** betreiben kann. Deshalb gibt es einen einzigen Next.js-Server, eine PostgreSQL-Datenbank und einen Dateiordner. Es gibt keine Microservices, keine Queue-Infrastruktur und keine Drittanbieter-Skripte im Browser.

```
Browser ──► Next.js 16 (App Router, Server Components, Server Actions)
              │  src/actions/*   Schreibvorgänge (Zod-Validierung, Rechteprüfung, Rate Limit, Audit-Log)
              │  src/lib/*       Fachlogik (Buchung, Verfügbarkeit, Zeit, Speicher, Mail)
              ├──► PostgreSQL (Drizzle ORM, Zeilensperren für Kapazität)
              ├──► Dateispeicher STORAGE_DIR/public (Bilder, als WebP neu kodiert)
              │                  STORAGE_DIR/private (Nachweise, nur Admin)
              └──► SMTP (optional; ohne SMTP nur Protokoll im Postausgang)
Aufgabenplaner ──► POST /api/cron (Bearer CRON_SECRET) alle 5–15 Minuten
```

## Technische Entscheidungen

| Thema | Entscheidung | Warum |
| --- | --- | --- |
| Framework | Next.js 16 App Router, React 19 | SEO-fähiges Server-Rendering, Formulare per Server Actions ohne eigene API |
| Rendering | `cacheComponents: false`, Root-Layout `dynamic = "force-dynamic"` | Fast jede Seite hängt von Sitzung, Sprache oder Live-Verfügbarkeit ab. Ein einfaches Modell ist für ein kleines Team besser wartbar. |
| Datenbank | PostgreSQL + Drizzle | Transaktionen mit `SELECT … FOR UPDATE` verhindern Überbuchung. Läuft bei jedem Anbieter (Supabase, Neon, Hetzner …). |
| Auth | Eigene Sitzungen (Cookie `aoc_session`, in der DB nur SHA-256 des Tokens), Passwort (scrypt) oder E-Mail-Link | Kein externer Anbieter nötig, volle Kontrolle über Daten (DSGVO) |
| E-Mail | Postausgang-Tabelle `notifications` + nodemailer | Jede Mail wird protokolliert. Ohne SMTP lautet der Status `logged_only`, nie „versendet“. Fehlgeschlagene Mails können im Admin erneut gesendet werden. |
| Dateien | Lokales Verzeichnis, Bilder werden mit sharp neu kodiert (EXIF/GPS entfernt), PDFs per Magic Bytes geprüft | Keine Cloud-Pflicht. Für S3 genügt der Austausch von `src/lib/storage.ts`. |
| Karte | Eigene schematische Regionalkarte (SVG) | Keine Kacheln von Drittanbietern, also keine Cookies und kein Einwilligungsbanner nötig |
| Schriften | Selbst gehostet (`@fontsource`) | Keine Google-Fonts-Abrufe (DSGVO) |
| Tracking | Keines. Nur aggregierte Zähler ohne Cookies (Partner-QR-Aufrufe, Seitenaufrufe pro Tag) | Es gibt keine Einwilligung, die eingeholt werden müsste |

## Datenmodell (Kurzfassung)

Das vollständige Schema steht in `src/db/schema.ts`, die Migrationen in `drizzle/`.

- **users / sessions / auth_tokens**: Rollen `member`, `moderator`, `admin`. Gastgeber ist keine Rolle, sondern ein `host_profiles`-Eintrag.
- **host_profiles / host_documents**: Status `draft → submitted → approved | changes_requested | rejected | suspended`. Nachweise liegen im privaten Speicher und sind nur für Staff über `/api/admin/dokumente/[id]` abrufbar. Jeder Abruf landet im Audit-Log.
- **offers**: Typ `meetup` (immer 0 €, technisch erzwungen) oder `experience`. Status `draft → pending_review → published | changes_requested | rejected | suspended | archived`.
- **occurrences**: Angebote und Termine sind getrennt. Jeder Termin hat Kapazität, Mindestzahl, Buchungsschluss, Entscheidungsfrist und optional einen eigenen Preis. Status: `scheduled | confirmed | cancelled | completed`.
- **reservations**: `pending_verification → active | expired`, `active → cancelled`; Anwesenheit separat (`unknown | attended | no_show`). Dazu kommen ein Preis-Snapshot (`snapshot`) zum Buchungszeitpunkt und ein Idempotenzschlüssel.
- **notifications**: Postausgang für alle E-Mails.
- **questions, reports, partners, partner_links, visit_stats, consents, audit_logs, rate_limits, site_settings, regions, places, categories**.

Alle Demo-Datensätze tragen `is_demo = true`.

## Buchungslogik (`src/lib/booking.ts`)

1. **Reservieren**: In einer Transaktion wird der Termin gesperrt. Danach wird geprüft:
   - Status, Buchungsschluss, Angebot veröffentlicht, freie Plätze (aktive + gehaltene).
   - Bei Treffen zusätzlich: Konto mit bestätigter E-Mail, die zur angegebenen Adresse passt.

   Plätze werden für 30 Minuten gehalten (`brand.reservationHoldMinutes`), bis die E-Mail bestätigt ist. Eingeloggte, verifizierte Nutzer werden sofort aktiv.
2. **Doppelklick-Schutz**: Der Idempotenzschlüssel kommt aus dem Formular. Dieselbe E-Mail kann pro Termin nur einmal aktiv sein.
3. **Bestätigung**: Der Teilnehmer bekommt eine Bestätigung mit Verwaltungslink (Code + Token), der Gastgeber eine Benachrichtigung.
4. **Mindestteilnehmer**: Zur Entscheidungsfrist bestätigt `processDeadlines()` den Termin automatisch, wenn die Mindestzahl erreicht ist. Andernfalls sagt es ihn ab und benachrichtigt alle. Gastgeber können vorher manuell bestätigen (`confirmOccurrenceManually`). „Garantierte“ Termine finden unabhängig von der Mindestzahl statt.
5. **Erinnerung** am Vortag. Nach dem Termin wird er auf `completed` gesetzt.
6. **Stornierung** ist für Teilnehmer per Link möglich. Gastgeber sagen nur mit Begründung ab, und alle werden informiert. Ein Termin mit Reservierungen kann nicht gelöscht, nur abgesagt werden.

## Rollen und Rechte (RBAC)

| Aktion | Gast | Mitglied | Gastgeber (eigene Daten) | Moderator | Admin |
| --- | --- | --- | --- | --- | --- |
| Erlebnis reservieren | ✓ (E-Mail-Bestätigung) | ✓ | ✓ | ✓ | ✓ |
| Treffen beitreten / anlegen | – | ✓ (verifiziert) | ✓ | ✓ | ✓ |
| Angebote/Termine verwalten | – | nur Treffen | ✓ | – | ✓ |
| Teilnehmerliste/CSV | – | – | ✓ (nur eigene Termine) | – | ✓ |
| Prüfen, Meldungen bearbeiten, Nachweise einsehen | – | – | – | ✓ | ✓ |
| Kategorien, Orte, Partner, Startseite, Benutzer, Demo-Daten | – | – | – | – | ✓ |

Jede Server Action prüft die Rechte serverseitig (`requireUser`, `requireAdmin`, `loadOwnOffer`, `loadOwnOccurrence`). Ausgeblendete Buttons sind kein Schutz.

## Sicherheit

- Eingaben werden mit Zod validiert. Rate Limits (DB-basiert, IP gehasht mit `HASH_SECRET`) gelten für Login, Registrierung, Reservierung, Formulare und Uploads. Öffentliche Formulare haben ein Honeypot-Feld.
- Uploads: Größenlimit, Typprüfung über den Inhalt, Neukodierung, zufällige Dateinamen. Die Route `/media` liefert nur `.webp` aus dem öffentlichen Bereich.
- CSV-Export schützt vor Formel-Injection (`=`, `+`, `-`, `@` werden entschärft) und wird protokolliert.
- QR-Codes werden nur für eigene Pfade erzeugt, damit kein Open Redirect entsteht. Weiterleitungen nach dem Login nur auf relative Pfade.
- Sicherheits-Header stehen in `next.config.ts`.
- Geheimnisse gibt es nur serverseitig: Im Client landen ausschließlich `NEXT_PUBLIC_*`-Variablen ohne Geheimwert.
- Ein Audit-Log erfasst Prüfentscheidungen, Sperren, Absagen, Exporte, Dokumentabrufe und Rollenänderungen.

## Internationalisierung

Die Oberfläche ist zweisprachig (Deutsch/Englisch) über `src/lib/i18n`. Die Sprache wird per Cookie gewählt. Angebotsinhalte erscheinen in der Sprache, in der der Gastgeber sie eingibt.

## SEO

- Metadaten und Canonical-URL je Seite, OG-Bilder aus echten Angebotsdaten (`/api/karte/[slug]`) und schema.org `Event` auf Detailseiten.
- `sitemap.xml` ohne Demo-Inhalte, stündlich neu erzeugt. Ortsseiten erscheinen erst ab 2 echten Angeboten in der Sitemap und stehen bis dahin auf `noindex`, damit keine Seiten mit dünnem Inhalt indexiert werden.
- `robots.txt` sperrt alles, solange nicht `NODE_ENV=production` und `ALLOW_INDEXING=1` gesetzt sind.

## Getrennte Oberflächen, ein Datenbestand (Entscheidung Dezember 2026)

- **App** (Gäste + Gastgeber, Gastgeber-Modus im Profil) und **Betreiber-Cockpit** (`/admin`, später gern eigene Subdomain `admin.…` mit Zwei-Faktor-Login) teilen sich **eine Datenbank**. Sie reden nie direkt miteinander; Änderungen laufen über die Datenbank.
- **Rechtstexte als Versionen** (noch umzusetzen in `src/`): Tabelle `legal_documents` (Schlüssel, Version, Text DE/EN, gültig ab, wesentlich ja/nein, Änderungsnotiz, erstellt von) und `legal_acceptances` (Nutzer, Dokument, Version, Zeitpunkt). Die App zeigt immer die neueste Version; bei wesentlicher Änderung wird beim nächsten Öffnen um Bestätigung gebeten. Jede Veröffentlichung landet im Audit-Log.
- **Umgebungen:** Entwicklung, Test/Demo (Beispieldaten), Live (echte Daten). Branches nur für einzelne Änderungen, die nach Prüfung in `main` übernommen werden.
- Die Demo in `demo/` bildet das nach: `./` (App) und `./betreiber/` (Cockpit) mit gemeinsamem Browser-Speicher.
