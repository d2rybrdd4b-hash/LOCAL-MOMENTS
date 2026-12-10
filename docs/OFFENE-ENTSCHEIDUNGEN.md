# Offene Entscheidungen und Prüfpunkte

## A. Rechtlich prüfen lassen (vor Livegang)

Ich bin kein Anwalt, und die Texte unter Impressum, Datenschutz, Teilnahmebedingungen, Gastgeberbedingungen, Stornierung und Richtlinien sind **Entwürfe**. Sie sind auf der Website als solche gekennzeichnet.

1. **Rolle der Plattform:** Die Plattform tritt als reine Vermittlerin auf, Vertragspartner ist der Gastgeber. Zu prüfen ist, ob das in allen Texten, E-Mails und auf den Detailseiten eindeutig ist, sodass keine Veranstalterhaftung entsteht.
2. **Fernabsatz/Widerruf:** Bei Freizeitveranstaltungen mit festem Termin besteht in der Regel kein Widerrufsrecht (§ 312g Abs. 2 Nr. 9 BGB). Das gilt jedoch für den Vertrag mit dem Gastgeber, nicht für die Plattform. Zu klären ist, welche Pflichtinformationen der Gastgeber bereitstellen muss.
3. **Plattform-Pflichten (P2B-Verordnung, DSA):**
   - Transparenz zum Ranking: Die Sortierung erfolgt nach Datum und Entfernung, ohne bezahlte Platzierung.
   - Meldeverfahren ist umgesetzt (`/melden`), Begründungspflicht bei Sperren ist umgesetzt (Pflicht-Notiz).
   - Zu prüfen ist, ob eine Kontaktstelle nach DSA benannt werden muss.
4. **DSGVO:**
   - Verzeichnis der Verarbeitungstätigkeiten anlegen.
   - AV-Verträge abschließen (Hoster, Datenbank, E-Mail).
   - Löschfristen festlegen (siehe C3).
   - Nachweise sind Ausweisdaten, also Datenminimierung prüfen: Reicht Sichtprüfung plus Löschung nach der Prüfung?
5. **Gastgeber-Nachweise:**
   - Welche Nachweise sind je Kategorie wirklich nötig (Gewerbe, Bergführer, Lebensmittelhygiene, Versicherung)?
   - Die Kategorie-Option „erfordert Fachqualifikation“ ist vorhanden. Die Anforderungen je Kategorie müssen noch fachlich festgelegt werden.
6. **Bilder:**
   - `public/demo` enthält Ausschnitte aus den bereitgestellten Design-Referenzbildern. Sie sind als „Beispielbild“ gekennzeichnet und **vor dem Livegang zu ersetzen**, solange die Rechte nicht geklärt sind.
   - Bei Gastgeber-Uploads wird die Rechtebestätigung abgefragt.
7. **Markenname „Local Moments“:** Markenrecherche (DPMA/EUIPO) und Domainverfügbarkeit prüfen (der Begriff ist beschreibend und wird international bereits verwendet – vor Logo-/Domainkauf prüfen lassen).

## B. Geschäftliche Entscheidungen

1. **Treffen veröffentlichen:**
   - Aktuell geht das *erste* Treffen eines Kontos in die Prüfung, weitere gehen direkt online (mit Meldefunktion).
   - Alternativen: alle prüfen (sicherer, aber mehr Aufwand) oder alle direkt (schneller, mehr Moderationsrisiko).
2. **Änderungen an veröffentlichten Angeboten:**
   - Aktuell werden sie ohne erneute Prüfung übernommen und im Audit-Log protokolliert.
   - Option: Änderungen an Titel, Preis oder Beschreibung erneut prüfen lassen.
3. **Partner-Statistiken:**
   - Partner sehen ihre Zahlen derzeit nicht selbst; der Admin kann sie weitergeben.
   - Option: ein Partner-Login mit eigener Statistikseite.
4. **Partner-Zuordnung von Reservierungen:**
   - Gezählt werden nur QR-Aufrufe, ohne Cookie und ohne Personenbezug.
   - Eine Zuordnung von Reservierungen zum Partner würde ein Cookie bzw. eine Einwilligung erfordern. Bewusst nicht umgesetzt.
5. **Sprache der Inhalte:**
   - Die Oberfläche ist DE/EN, die Inhalte nur in Gastgebersprache.
   - Englische Inhalte wären z. B. als optionales zweites Textfeld oder als KI-Übersetzung mit Freigabe durch den Gastgeber möglich.
6. **Regionen:**
   - Das Datenmodell unterstützt mehrere Regionen, aktiv ist nur „Allgäu“.
   - Zu entscheiden ist, ob und wann weitere Regionen (z. B. Bodensee, Werdenfels) hinzukommen.
7. **Bewertungen:**
   - Bewusst keine Bewertungen in Phase 1, keine erfundenen Bewertungen.
   - Später möglich: nur verifizierte Teilnehmende nach dem Termin.

## C. Technische Entscheidungen

1. **Hosting:** VPS (empfohlen, günstig, persistenter Speicher) oder Serverless (dann S3-Umbau nötig) – siehe SETUP.
2. **Kartenkacheln:** Bei Bedarf echter Karten siehe Erweiterungsplan. Kacheln von Drittanbietern benötigen ggf. einen Datenschutzhinweis.
3. **Löschfristen:**
   - Vorschlag: Reservierungsdaten 12 Monate nach dem Termin anonymisieren.
   - Nachweise nach Ablauf bzw. 6 Monate nach Ende der Gastgeberschaft löschen.
   - **Noch nicht automatisiert**: Der Cron-Job müsste dafür erweitert werden.
4. **Kontolöschung und Auskunft:**
   - Self-Service unter *Konto*: Datenexport (JSON) und Kontolöschung (künftige Reservierungen werden storniert, vergangene anonymisiert).
   - Zu entscheiden ist, wie mit Konten umgegangen wird, die noch eigene veröffentlichte Angebote haben.
