# Erweiterungsplan (nach Phase 1)

Phase 1 hat bewusst **keine Onlinezahlung, keine Provision und keine Gebühren**. Die folgenden Erweiterungen sind so geplant, dass das bestehende Datenmodell erhalten bleibt. Jede Stufe sollte erst kommen, wenn die vorherige trägt: echte Gastgeber, echte Reservierungen, wiederkehrende Teilnehmende.

## Stufe 2 – Sichtbarkeit und Einnahmen ohne Zahlungsabwicklung

| Idee | Umsetzung | Aufwand |
| --- | --- | --- |
| **Gastgeber-Abo „Plus“** (z. B. 9–19 €/Monat) | Mehr Bilder, Hervorhebung auf Ortsseiten (klar als „hervorgehoben“ gekennzeichnet), erweiterte Statistik. Abrechnung per Rechnung oder Lastschrift außerhalb der Plattform, Feld `host_profiles.plan`. | klein |
| **Regionale Sponsoren/Partner** | Kennzeichnung „Partner“ auf Orts- und Startseite (Startseiten-Inhalte gibt es im Admin bereits). Keine Vermischung mit redaktionellen Inhalten. | klein |
| **Partner-Login** | Hotels und Tourist-Infos sehen ihre eigenen QR-Statistiken (Tabelle `partners` + Rolle `partner`). | klein |
| **Echte Kartenkacheln** | MapLibre GL mit selbst gehosteten Vektorkacheln (Protomaps-Datei auf eigenem Speicher), alternativ OpenFreeMap. `src/components/region-map.tsx` lässt sich austauschen, Marker-Daten sind vorhanden. Datenschutzhinweis ergänzen, wenn ein Drittanbieter genutzt wird. | mittel |

## Stufe 3 – Onlinezahlung (optional)

Ausgangspunkt ist **Stripe Connect (Express-Konten)** oder **Mollie Connect**. Die Plattform wird dabei nicht zum Händler, das Geld fließt direkt an den Gastgeber.

1. **Datenmodell:**
   - `host_profiles.payment_account_id`, `payment_onboarded_at`.
   - Eine neue Tabelle `payments` (reservation_id, provider_ref, amount, fee, status, refunded_amount).
   - Der Preis-Snapshot in `reservations.snapshot` ist bereits vorhanden.
2. **Ablauf:**
   - Die Reservierung hält Plätze wie heute. Statt E-Mail-Bestätigung folgt der Checkout, der Webhook `checkout.session.completed` setzt die Reservierung auf `active`.
   - Die bestehende Logik `expireHolds` gibt Plätze bei Abbruch frei.
3. **Mindestteilnehmer:**
   - Zahlung erst bei Bestätigung des Termins einziehen (manuelle Capture innerhalb von 7 Tagen) oder bei automatischer Absage vollständig erstatten.
   - `processDeadlines()` ist die zentrale Stelle dafür.
4. **Storno:** Die Erstattungsregel kommt aus `offers.cancellationPolicy`, die dafür strukturiert werden muss (Fristen + Prozentsätze statt Freitext).
5. **Recht/Steuer:**
   - Prüfen, ob die Plattform durch Zahlungsabwicklung unter das ZAG fällt (bei Connect in der Regel nicht).
   - Meldepflichten nach dem Plattformen-Steuertransparenzgesetz (DAC7) prüfen.
   - AGB und Datenschutz anpassen.
6. **Pro Gastgeber umschaltbar:** „Vor Ort zahlen“ bleibt als Option erhalten.

## Stufe 4 – Provision und weitere Produkte

- **Provision** (z. B. 5–10 %) als `application_fee_amount` bei Connect. Muss transparent auf Gastgeberbedingungen und Dashboard ausgewiesen werden, nie versteckt beim Teilnehmer.
- **Gutscheine:** Tabelle `vouchers` (Code, Wert, Restwert, Gültigkeit). Nur sinnvoll mit Onlinezahlung. Gutscheine sind steuerlich Einzweck- oder Mehrzweckgutscheine, das muss steuerlich geklärt werden.
- **Mitgliedschaft „Local Moments Club“** für Teilnehmende: z. B. früherer Zugang zu Terminen, Mitgliederabende. Erst wenn eine Community da ist.
- **Bewertungen:** nur von Teilnehmenden mit Status `attended` (Anwesenheit wird bereits erfasst), mit Moderation, ohne Sternemanipulation.

## KI-Funktionen

Die Schnittstelle `TextAssistant` in `src/lib/ai.ts` ist vorbereitet, aktiv ist `DisabledAssistant`.

Vorgesehene Einsätze, jeweils **nur als Vorschlag, den der Mensch bestätigt**:
- Formulierungshilfe für Angebotsbeschreibungen im Wizard
- Übersetzung DE → EN für Angebotsinhalte
- Social-Media-Texte im Werbematerial (die Vorlage `socialTemplate()` arbeitet heute ohne KI)
- Vorprüfung von Meldungen (Priorisierung, keine automatische Sperre)

Zur Aktivierung wird ein Anbieter mit EU-Datenverarbeitung bzw. AV-Vertrag gebraucht. Die Implementierung erfolgt über `TextAssistant`, gesteuert über eine Umgebungsvariable (z. B. `AI_PROVIDER`). Die Ausgaben werden als „KI-Vorschlag“ gekennzeichnet. Kosten: meist wenige Cent pro Text, nutzungsabhängig.

## Reihenfolge-Empfehlung

1. Phase 1 live mit 5–15 echten Gastgebern und regelmäßigen Treffen
2. Partner-Login und Gastgeber-Plus (erste Einnahmen ohne Zahlungsrisiko)
3. Echte Karte, falls von Nutzern gewünscht
4. Onlinezahlung nur, wenn Gastgeber sie aktiv nachfragen (No-Shows, Vorkasse)
5. Provision, Gutscheine und Mitgliedschaft
