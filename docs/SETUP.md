# Einrichtung und Betrieb

## 1. Lokal entwickeln

```bash
# PostgreSQL (Beispiel Docker)
docker run -d --name aoc-db -e POSTGRES_USER=aoc -e POSTGRES_PASSWORD=aoc -e POSTGRES_DB=aoc_dev -p 5432:5432 postgres:16
docker exec aoc-db createdb -U aoc aoc_test      # für npm test

npm install
cp .env.example .env
npm run db:migrate && npm run db:seed && npm run db:seed:demo
npm run dev
```

Ohne SMTP landen alle E-Mails im Postausgang. Du siehst sie unter **Admin → E-Mails** mit dem Status „nur protokolliert“. Bestätigungslinks lassen sich dort zum lokalen Testen kopieren.

## 2. Datenbank in Produktion

Jede PostgreSQL ≥ 14 funktioniert. Folgende Optionen sind erprobt bzw. empfohlen:

- **Supabase** (EU-Region Frankfurt wählen): Verwende den Connection String im Modus **Session** (Port 5432), nicht „Transaction“ (6543), weil die Buchung Zeilensperren innerhalb von Transaktionen nutzt. Supabase-Auth und Supabase-Storage werden *nicht* benötigt.
- **Neon** (EU-Region): Verwende den Pooled Connection String.
- **Eigener Server** (z. B. Hetzner) mit verwaltetem oder selbst betriebenem Postgres.

Migration bei jedem Deployment: `npm run db:migrate` (idempotent). Basisdaten einmalig: `npm run db:seed`. **Demo-Daten in Produktion nicht einspielen** – oder vor dem Livegang entfernen.

Den ersten Admin legst du an, indem du dich normal registrierst und die Rolle anschließend in der Datenbank setzt:

```sql
update users set role = 'admin' where email = 'du@deine-domain.de';
```

## 3. E-Mail (SMTP)

Du brauchst einen Anbieter mit Server in der EU und AV-Vertrag, z. B. Brevo, Mailjet, Postmark (EU), Scaleway TEM oder das SMTP deines Webhosters.

1. Richte die Absenderdomain ein: SPF, DKIM und DMARC laut Anbieter.
2. Trage in `.env` ein: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE` (true bei Port 465) und `MAIL_FROM`.
3. Setze `ADMIN_NOTIFY_EMAIL` für Kontaktformular, Meldungen, Partneranfragen und neue Prüfungen.
4. Prüfe unter Admin → E-Mails, ob der Status „versendet“ erscheint. Fehlgeschlagene Mails lassen sich dort erneut senden.

## 4. Hosting

Die App ist ein normaler Node.js-Server (`npm run build && npm run start`). Dateien werden lokal gespeichert, deshalb braucht der Server ein **dauerhaftes Verzeichnis** für `STORAGE_DIR`.

| Variante | Geeignet | Hinweis |
| --- | --- | --- |
| VPS (Hetzner, netcup) + Coolify/Dokploy oder systemd + Caddy | ✓ empfohlen | Günstig und EU-Standort. Persistenter Speicher ist automatisch vorhanden. |
| Render, Railway, Fly.io (EU) | ✓ | Ein persistentes Volume für `STORAGE_DIR` einbinden |
| Vercel/Netlify (Serverless) | nur mit Umbau | Es gibt kein dauerhaftes Dateisystem: `src/lib/storage.ts` muss auf S3-kompatiblen Speicher umgestellt werden (siehe unten). Das Upload-Limit von Serverless-Funktionen beachten. |

Beispiel für einen Server mit systemd und Caddy:

```
# /etc/caddy/Caddyfile
deine-domain.de {
  reverse_proxy localhost:3000
}
```

### Speicher auf S3 umstellen (optional)

`src/lib/storage.ts` kapselt alle Dateizugriffe: `savePublicImage`, `savePrivateDocument`, `readStored` und `removeStored`. Für S3-kompatible Speicher (Hetzner Object Storage, Scaleway, Cloudflare R2) ersetzt du diese vier Funktionen durch Aufrufe des AWS-SDK. Die öffentlichen Pfade bleiben `/media/...`, und die Route `src/app/media/[...path]/route.ts` liefert dann aus dem Bucket aus. Nachweise müssen weiterhin in einem **privaten** Bucket liegen.

## 5. Aufgabenplaner (Cron) – Pflicht

Fristen werden nur verarbeitet, wenn `/api/cron` regelmäßig aufgerufen wird. Dazu gehören:
- Abgelaufene Halte-Plätze freigeben.
- Mindestteilnehmer-Entscheidung treffen.
- Erinnerungen am Vortag versenden.
- Vergangene Termine abschließen.

Empfohlen ist ein Aufruf **alle 5–10 Minuten**.

```bash
# crontab -e  (auf dem Server)
*/5 * * * * cd /pfad/zur/app && APP_URL=https://deine-domain.de CRON_SECRET=… npm run cron >> /var/log/aoc-cron.log 2>&1

# oder ohne Node, z. B. über einen externen Cron-Dienst:
curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://deine-domain.de/api/cron
```

Die Antwort enthält eine Zusammenfassung, zum Beispiel `{"expired":0,"confirmed":1,"cancelled":0,"completed":2,"reminders":5}`.

## 6. Backups

- **Datenbank:** täglich `pg_dump` oder die Backup-Funktion des Anbieters (Supabase/Neon bieten automatische Backups, auf den Aufbewahrungszeitraum achten).
- **Dateien:** `STORAGE_DIR` täglich sichern, z. B. mit restic oder Hetzner Storage Box. Es enthält Ausweis- und Gewerbenachweise, deshalb die Sicherung verschlüsselt ablegen.
- **Wiederherstellung einmal testen**, bevor die Plattform live geht.

## 7. Checkliste vor dem Livegang

- [ ] Rechtstexte anwaltlich geprüft, Platzhalter in `src/config/brand.ts` (`operator`) ausgefüllt und „Entwurf“-Hinweise entfernt – geprüfte Fassungen unter `/admin/rechtstexte` als neue Version veröffentlichen
- [ ] Demo-Daten entfernt (Admin → Demo-Daten) und `NEXT_PUBLIC_SHOW_DEMO_HINTS=false`
- [ ] SMTP eingerichtet und Testmails an Gmail/GMX/Web.de ohne Spam-Einstufung angekommen
- [ ] Cron läuft (Log zeigt alle 5 Minuten eine Antwort mit `"ok":true`)
- [ ] `CRON_SECRET` und `HASH_SECRET` sind lange Zufallswerte (`openssl rand -hex 32`)
- [ ] HTTPS aktiv, `APP_URL` korrekt
- [ ] Backups eingerichtet und Wiederherstellung getestet
- [ ] Eigene Fotos mit geklärten Rechten: `public/demo` enthält nur Ausschnitte aus den Design-Referenzbildern und muss ersetzt werden
- [ ] `ALLOW_INDEXING=1` erst setzen, wenn echte Inhalte online sind
- [ ] AV-Verträge mit Hoster, Datenbank- und E-Mail-Anbieter abgeschlossen und im Verzeichnis der Verarbeitungstätigkeiten erfasst
