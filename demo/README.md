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
