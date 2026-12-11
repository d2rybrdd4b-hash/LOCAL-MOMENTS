# Marktstart: Was technisch fertig ist und was fehlt

Stand: Dezember 2026. Die Demo (`demo/`) zeigt die Abläufe. Die echte Plattform (Next.js, `src/`) ist die Grundlage für den Start.

## Schon in der echten Plattform vorhanden

| Funktion | Wo im Code |
| --- | --- |
| Reservieren ohne Konto, E-Mail-Bestätigung (Double-Opt-in), Verwalten per Link | `src/actions/booking.ts`, `src/lib/booking.ts` (`createReservation`, `verifyReservation`, `getReservationByManageToken`) |
| Erinnerung ca. 24 h vorher per E-Mail, Mindestteilnehmer-Fristen | `processDeadlines` in `src/lib/booking.ts`, Aufruf über `/api/cron` alle 5 Minuten |
| E-Mail-Warteschlange mit Wiederholung | `src/lib/mail.ts` (`queueMail`, `deliverQueued`) |
| Kalender-Datei (.ics) | `/api/ics/[code]` |
| QR-Code | `/api/qr` |
| Umkreis-Filter in der Suche | `src/components/explore.tsx` |
| Besuchszählung ohne Cookies (pro Tag und Quelle) | `/api/visit`, Tabelle `visitStats` |
| Versionierte Rechtstexte mit Nachweis | `src/actions/legal.ts`, Admin-Editor |

## In der Demo neu, für die echte Plattform noch umzusetzen

| Funktion | Aufwand (grob) | Hinweis |
| --- | --- | --- |
| Leichter Ablauf für kostenlose Treffen (2 Schritte, Ausweis nur bei Bedarf) | mittel | Regeln: erstes Treffen wird geprüft; Ausweis bei Treffen zu Hause, mit Kindern oder über 15 Personen |
| Bezahlte Gastgeber: erst Angebot, dann Nachweise; „Später weitermachen“ | mittel | Entwurf serverseitig speichern |
| Rückruf-Wunsch „Wir richten es mit dir ein“ | klein | Formular + Liste im Admin |
| Melden pausiert ein Angebot sofort, Admin gibt frei oder sperrt | klein | Status `review` ergänzen |
| Gastgeber-Cockpit (Aufrufe, Weg zur Buchung, Auslastung, Herkunft, Tipps) + Monatsbericht per E-Mail | mittel | Zähler pro Angebot, Tag und Quelle (Suche, Link, QR, Partner), ohne Personenbezug |
| Danke-Mail nach dem Termin mit privatem Feedback an den Gastgeber | klein | keine öffentlichen Bewertungen, solange nicht echt und geprüft |
| Teilen-Link `?o=<id>`, QR-Aushang zum Drucken | klein | QR-API vorhanden, Druckvorlage ergänzen |
| Startseite: Begrüßung, Themen-Chips, Umkreis-Knopf, Partner-Laufleiste | mittel | Design aus `demo/app.css` übernehmen |
| Start-Verhalten: Intro einmal pro Tag, nach 30 Min. Pause zurück zur Startseite | klein | nur Oberfläche |

## Vor dem Start außerdem nötig

- Hosting mit Datenbank in der EU, Mail-Versand mit eigener Domain (SPF, DKIM, DMARC).
- Lizenzierter Kartenanbieter statt der Demo-Kacheln.
- Rechtstexte anwaltlich prüfen lassen, inklusive Standort-Absatz.
- Testphase: 5 Gastgeber und 10 Gäste, zwei Wochen, mit Beobachtung.
- Keine SMS: Erinnerungen und Bestätigungscodes laufen ausschließlich per E-Mail (keine laufenden SMS-Kosten).
