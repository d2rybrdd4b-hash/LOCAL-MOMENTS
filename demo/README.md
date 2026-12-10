# Demo-App „Local Moments“

Eigenständige, klickbare Web-App zum Vorführen bei Hotels, Handwerksbetrieben und Kursanbietern.
Läuft ohne Server: reines HTML/CSS/JavaScript, Daten bleiben im Browser des jeweiligen Geräts.

- **Online:** wird automatisch über GitHub Pages veröffentlicht (`.github/workflows/demo-pages.yml`), sobald sich etwas in diesem Ordner auf `main` ändert.
- **Aufs Handy holen:** Adresse öffnen → iPhone: Teilen → „Zum Home-Bildschirm“, Android: Menü → „App installieren“. Danach startet sie wie eine App und funktioniert auch offline.
- **Lokal öffnen:** `index.html` im Browser öffnen.
- **Vor einer Vorführung:** Profil → „Vorschau zurücksetzen“ – startet wieder mit dem Intro-Bild. Mit `?nosplash` an der Adresse wird das Intro übersprungen.

Inhalte (Angebote, Gastgeber, Termine) stehen in `data.js`. Zusätzliche, frei erfundene Beispielangebote im ganzen Allgäu (Demo-Füllung) stehen in `data-demo.js`: als Betreiber unter „Übersicht → Zusätzliche Beispielangebote“ ein- und ausblendbar; ganz entfernen durch Löschen der Datei und ihrer Zeile in `index.html`. Fotos in `img/` sind als Beispielfotos gekennzeichnet.
Es wird nichts bezahlt, gespeichert oder verschickt außerhalb des Browsers.

## Karte

Die Karte nutzt [Leaflet](https://leafletjs.com) (BSD-2, liegt in `vendor/leaflet/`) und die freien Kacheln von OpenStreetMap
(`tile.openstreetmap.org`, Einstellung `map` in `data.js`). Das reicht für Demo und Beta mit wenig Besuchern und funktioniert für
ganz Bayern, Österreich und darüber hinaus. **Für den Marktstart** muss ein Kachel-Anbieter mit Lizenz eingetragen werden
(z. B. MapTiler, Stadia Maps oder ein eigener Server), weil die OSM-Server keinen Dauerbetrieb einer App erlauben
(Nutzungsrichtlinie: https://operations.osmfoundation.org/policies/tiles/). Dazu nur `tiles` und `attr` in `data.js` ändern.
Der Namensnachweis „© OpenStreetMap-Mitwirkende“ muss sichtbar bleiben.

## Web & Desktop

- Läuft im Browser auf Handy, Tablet, Laptop und PC. Ab 900 px Breite erscheint eine Seitenleiste statt der unteren Leiste.
- Installierbar als App (PWA): Button „App installieren“ im Seitenfuß.
- Handy-Vorschau am Rechner: `index.html?phone`.

## Marke & Lizenzen

- Logo und App-Icon als Vektor: `brand/mark.svg`, `brand/icon.svg`.
- Feine Linien-Icons: `img/li/`.
- Schrift Newsreader (SIL Open Font License): `vendor/fonts/`, Lizenz in `LICENSE-Newsreader.txt`.
- Die Beispielpartner in `data-demo.js` (`C.partners`) sind frei erfunden. Sie werden mit dem Betreiber-Schalter „Fülldaten ausblenden“ ebenfalls ausgeblendet.
- Konzeptpapier: `../docs/KONZEPT.md`.

## Zwei Adressen: App und Betreiber-Cockpit

| Adresse | Für wen | Inhalt |
|---|---|---|
| `…/LOCAL-MOMENTS/` | Gäste und Gastgeber | Entdecken, buchen; im Profil „Zum Gastgeber-Modus wechseln“ |
| `…/LOCAL-MOMENTS/betreiber/` | nur Betreiber | Übersicht/Statistik, Freigaben, Rechtliches (Versionen), Meldungen, Protokoll |

- Beide Seiten nutzen **denselben Code und dieselben Daten** (in der Demo: Speicher des Browsers). Was im Cockpit geändert wird, erscheint sofort in der App, auch in einem anderen Tab.
- **Rechtstexte:** Im Cockpit unter „Rechtliches“ eine neue Version veröffentlichen. Bei „wesentlicher Änderung“ sehen Gäste und Gastgeber beim nächsten Öffnen einen Hinweis und bestätigen ihn. Die Bestätigungen erscheinen im Cockpit.
- **Protokoll:** Freigaben, Ablehnungen und neue Rechtstext-Versionen werden mit Zeitpunkt festgehalten.
- **Grenzen der Demo:** Kein Server, daher nur auf demselben Gerät und im selben Browser synchron. Das Cockpit hat keinen echten Login; es ist nicht verlinkt und für Suchmaschinen gesperrt (`noindex`), aber nicht geschützt. In der echten App (`src/`) gibt es dafür Rollen, Login und eine Datenbank.
- Direktlink aus dem Cockpit in die App: `…/LOCAL-MOMENTS/?show=datenschutz` öffnet die Datenschutzerklärung.
