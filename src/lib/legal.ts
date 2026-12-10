import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, type DbOrTx } from "@/db";
import { legalAcceptances, legalDocuments, type User } from "@/db/schema";
import { brand } from "@/config/brand";
import { audit } from "@/lib/audit";
import { pendingLegalKeys } from "@/lib/legal-format";

/**
 * Rechtstexte mit Versionen.
 * - Version 1 ist die Ausgangsfassung unten (bis die Administration eine neue Version veröffentlicht).
 * - Jede neue Version wird in legal_documents gespeichert und ist sofort öffentlich.
 * - Bei „wesentlichen“ Änderungen bestätigen angemeldete Nutzer die neue Fassung (legal_acceptances).
 */
export type LegalKey = "impressum" | "datenschutz" | "teilnahmebedingungen" | "gastgeberbedingungen" | "richtlinien" | "stornierung";

/** audience: wer eine wesentliche Änderung bestätigen muss (null = niemand, rein informativ). */
export const LEGAL_DOCS: { key: LegalKey; title: string; path: string; audience: "all" | "hosts" | null }[] = [
  { key: "impressum", title: "Impressum", path: "/impressum", audience: null },
  { key: "datenschutz", title: "Datenschutzerklärung", path: "/datenschutz", audience: "all" },
  { key: "teilnahmebedingungen", title: "Teilnahmebedingungen", path: "/teilnahmebedingungen", audience: "all" },
  { key: "richtlinien", title: "Community-Richtlinien", path: "/richtlinien", audience: "all" },
  { key: "gastgeberbedingungen", title: "Gastgeberbedingungen", path: "/gastgeberbedingungen", audience: "hosts" },
  { key: "stornierung", title: "Stornierung & Absagen", path: "/stornierung", audience: null },
];

export const legalDoc = (key: string) => LEGAL_DOCS.find((d) => d.key === key) ?? null;

/** Ausgangsfassungen (Version 1). Entwürfe – vor dem Livebetrieb juristisch prüfen lassen. */
export function defaultLegalBody(key: LegalKey): string {
  const o = brand.operator;
  switch (key) {
    case "impressum":
      return `## Angaben gemäß § 5 DDG
${o.name}
${o.street}
${o.city}

## Kontakt
E-Mail: ${o.email}
Telefon: ${o.phone}

## Umsatzsteuer
${o.vatId}

## Verantwortlich für den Inhalt
${o.responsible}

## Rolle der Plattform
${brand.name} ist eine Plattform zur Vermittlung von Reservierungen. Vertragspartner für Erlebnisse sind ausschließlich die jeweiligen Gastgeber. Über die Plattform werden keine Zahlungen abgewickelt.

## Verbraucherstreitbeilegung
[Angabe, ob Bereitschaft oder Verpflichtung zur Teilnahme an einem Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle besteht – rechtlich prüfen.]

## Bildnachweise
Mit „Beispielbild“ markierte Fotos sind Platzhalter (teilweise KI-generiert) und werden vor dem Livebetrieb durch eigene, rechtlich geklärte Fotos ersetzt.`;
    case "datenschutz":
      return `## 1. Verantwortlicher
${o.name}, ${o.street}, ${o.city}, ${o.email}

## 2. Grundsätze
Wir erheben so wenige Daten wie möglich. Es gibt keine Werbe- oder Analyse-Tracker, keine Werbe-Cookies und keine Weitergabe an Werbenetzwerke. Für die Anmeldung wird ein technisch notwendiges Sitzungs-Cookie verwendet; die Spracheinstellung wird in einem Cookie gespeichert.

## 3. Reservierungen
Für eine Reservierung verarbeiten wir Name, E-Mail-Adresse, ggf. Telefonnummer, Anzahl der Personen und eine optionale Nachricht (Art. 6 Abs. 1 lit. b DSGVO). Diese Daten erhält der jeweilige Gastgeber zur Durchführung des Termins. Gastgeber sind verpflichtet, die Daten nur dafür zu nutzen.

## 4. Kundenkonto
Für ein Konto speichern wir Name, E-Mail-Adresse und ein gehashtes Passwort. Du kannst deine Daten jederzeit im Konto exportieren und dein Konto löschen. Wir speichern außerdem, welche Fassung unserer Rechtstexte du wann bestätigt hast (Nachweis, Art. 6 Abs. 1 lit. c und f DSGVO).

## 5. Gastgeber-Nachweise
Nachweise (z. B. Ausweis, Gewerbeanmeldung) werden in einem nicht öffentlichen Speicher abgelegt und nur von der Administration zur Prüfung eingesehen. Jeder Abruf wird protokolliert. [Löschfristen festlegen, z. B. Löschung 6 Monate nach Beendigung der Gastgebertätigkeit.]

## 6. E-Mail-Versand
Transaktionale E-Mails (Bestätigungen, Absagen, Erinnerungen) werden über [Name des E-Mail-Dienstleisters, Sitz, AV-Vertrag] versendet.

## 7. Newsletter
Den Newsletter erhältst du nur nach ausdrücklicher Einwilligung mit Bestätigungslink (Double-Opt-in, Art. 6 Abs. 1 lit. a DSGVO). Abmeldung jederzeit.

## 8. Statistik
Wir zählen Seitenaufrufe über Partnerlinks und die Herkunft (z. B. „direkt“) nur als Tagessumme ohne IP-Adresse, Cookie oder Geräte-Kennung.

## 9. Standort
Die Umkreissuche nutzt deinen Standort nur nach deiner Zustimmung im Browser und nur für die aktuelle Suche. Er wird nicht gespeichert.

## 10. Hosting
[Hosting-Anbieter, Serverstandort, Auftragsverarbeitungsvertrag]

## 11. Speicherdauer
[Fristen festlegen: z. B. Reservierungsdaten 12 Monate nach dem Termin, Protokolle 12 Monate, Rate-Limit-Daten 24 Stunden.]

## 12. Deine Rechte
Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch und Beschwerde bei einer Aufsichtsbehörde (z. B. BayLDA).`;
    case "teilnahmebedingungen":
      return `## 1. Rolle der Plattform
${brand.name} vermittelt Reservierungen. Der Vertrag über die Teilnahme kommt ausschließlich zwischen dir und dem jeweiligen Gastgeber zustande. Inhalt, Durchführung und Sicherheit des Erlebnisses verantwortet der Gastgeber.

## 2. Reservierung
- Eine Reservierung wird erst wirksam, wenn du deine E-Mail-Adresse über den zugesandten Link bestätigt hast. Bis dahin halten wir die Plätze für ${brand.reservationHoldMinutes} Minuten.
- Mit der Reservierung verpflichtest du dich zur Teilnahme bzw. zur rechtzeitigen Stornierung.
- Eine Reservierung ist keine Zahlungsbestätigung.

## 3. Bezahlung
Die Bezahlung erfolgt direkt beim Veranstalter. Über diese Plattform wird keine Zahlung abgewickelt. Es fallen keine Plattformgebühren an. Die Zahlungsmodalitäten nennt der Gastgeber beim Angebot.

## 4. Mindestteilnehmerzahl
Viele Termine finden erst ab einer Mindestteilnehmerzahl statt. Wird sie bis zur angegebenen Entscheidungsfrist nicht erreicht, wird der Termin automatisch abgesagt und du wirst informiert. Ein einmal bestätigter Termin bleibt bestätigt, auch wenn später jemand storniert.

## 5. Stornierung
Siehe [Stornierung](/stornierung) sowie die Stornobedingungen des jeweiligen Gastgebers.

## 6. Kostenlose Treffen
Kostenlose Gemeinschaftstreffen werden von Privatpersonen organisiert. Sie sind keine professionellen Leistungen; jede Person nimmt eigenverantwortlich teil. Es gelten die [Community-Richtlinien](/richtlinien).

## 7. Haftung
[Haftungsregelungen juristisch formulieren lassen.]`;
    case "gastgeberbedingungen":
      return `## 1. Leistung der Plattform
Die Plattform stellt Gastgebern in Phase 1 kostenlos eine Veröffentlichungs- und Reservierungsfunktion zur Verfügung. Es werden keine Zahlungen abgewickelt, keine Provisionen erhoben und keine Auszahlungen vorgenommen.

## 2. Pflichten der Gastgeber
- Wahrheitsgemäße Angaben zu Person, Tätigkeit, Qualifikationen, Preisen und Ablauf
- Eigenverantwortliche Einhaltung von Gewerbe-, Steuer-, Versicherungs-, Hygiene- und Genehmigungspflichten
- Abschluss einer angemessenen Haftpflichtversicherung, bei risikoreichen Aktivitäten zwingend
- Nutzung von Teilnehmerdaten ausschließlich zur Durchführung des jeweiligen Termins
- Rechtzeitige Absage mit Begründung, wenn ein Termin nicht stattfinden kann
- Nur Bilder verwenden, an denen die nötigen Rechte bestehen

## 3. Prüfung
Wir prüfen Angaben und Nachweise stichprobenartig bzw. im angegebenen Umfang. Öffentlich wird genau angezeigt, was geprüft wurde. Eine Prüfung ersetzt nicht die eigene Verantwortung des Gastgebers.

## 4. Sperrung
Bei Verstößen können Profile und Angebote gesperrt werden. Kommende Termine werden dann abgesagt und Teilnehmende informiert.

## 5. Änderungen
Spätere kostenpflichtige Funktionen (z. B. Onlinezahlung, Provision) werden nur nach vorheriger Ankündigung und Zustimmung eingeführt.`;
    case "richtlinien":
      return `${brand.name} soll Menschen offline zusammenbringen – respektvoll, sicher und ohne Druck.

## Für alle
- Respektvoller Umgang, keine Diskriminierung, keine Belästigung
- Keine Kontaktdaten anderer weitergeben; keine privaten Wohnadressen als Treffpunkt
- ${brand.name} ist keine Dating-Plattform und kein soziales Netzwerk: kein Feed, keine Follower, keine Likes
- Fragen zu Angeboten sind für organisatorische Themen gedacht und werden moderiert

## Kostenlose Treffen
- Wirklich kostenlos und nicht kommerziell – kein verstecktes Verkaufen, keine Werbeveranstaltung
- Öffentlicher Treffpunkt; eigene Kosten (z. B. Getränke) ehrlich angeben
- Keine Umgehung professioneller Anforderungen: Geführte Bergtouren, Klettern, Kurse mit Sicherheitsrisiko o. Ä. nur durch geprüfte Gastgeber

## Erlebnisse
- Ehrliche Beschreibung, echte Fotos, keine künstliche Verknappung oder erfundene Bewertungen
- Preise vollständig angeben; Bezahlung erfolgt direkt beim Gastgeber

Verstöße kannst du jederzeit [melden](/melden).`;
    case "stornierung":
      return `## Du möchtest stornieren
Nutze den Link „Reservierung verwalten“ aus deiner Bestätigungs-E-Mail oder storniere in deinem Konto. Der Platz wird sofort wieder frei.

Ob und welche Kosten bei kurzfristiger Stornierung anfallen, regelt der Gastgeber in seinen Stornobedingungen (beim Angebot angegeben).

## Der Gastgeber sagt ab
Du erhältst eine E-Mail mit Begründung. Da über die Plattform nichts bezahlt wurde, ist keine Erstattung über uns nötig.

## Mindestteilnehmerzahl nicht erreicht
Der Termin wird zur angegebenen Entscheidungsfrist automatisch abgesagt; alle Teilnehmenden werden informiert.

## Wetter
Bei wetterabhängigen Terminen entscheidet der Gastgeber nach seiner beim Angebot genannten Regelung und informiert dich rechtzeitig.`;
  }
}

export type CurrentLegal = { key: LegalKey; title: string; version: number; body: string; publishedAt: Date | null; material: boolean; note: string | null };

/** Aktuelle Fassung: neueste veröffentlichte Version oder die Ausgangsfassung (Version 1). */
export async function getCurrentLegal(key: LegalKey, tx: DbOrTx = db): Promise<CurrentLegal> {
  const doc = legalDoc(key)!;
  const [row] = await tx.select().from(legalDocuments).where(eq(legalDocuments.key, key)).orderBy(desc(legalDocuments.version)).limit(1);
  if (!row) return { key, title: doc.title, version: 1, body: defaultLegalBody(key), publishedAt: null, material: false, note: null };
  return { key, title: row.title, version: row.version, body: row.body, publishedAt: row.publishedAt, material: row.material, note: row.note };
}

export async function listLegalVersions(key: LegalKey) {
  return db.select().from(legalDocuments).where(eq(legalDocuments.key, key)).orderBy(desc(legalDocuments.version));
}

/** Für die Admin-Übersicht: aktuelle Version je Dokument. */
export async function legalOverview() {
  const rows = await db
    .select({ key: legalDocuments.key, version: sql<number>`max(${legalDocuments.version})::int`, publishedAt: sql<Date>`max(${legalDocuments.publishedAt})` })
    .from(legalDocuments)
    .groupBy(legalDocuments.key);
  return LEGAL_DOCS.map((d) => {
    const r = rows.find((x) => x.key === d.key);
    return { ...d, version: r?.version ?? 1, publishedAt: r ? new Date(r.publishedAt) : null };
  });
}

export async function countAcceptances(key: LegalKey, version: number) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(legalAcceptances).where(and(eq(legalAcceptances.key, key), eq(legalAcceptances.version, version)));
  return Number(r?.n ?? 0);
}

/** Neue Version veröffentlichen (nur Administration). Versionsnummer wird in einer Transaktion vergeben. */
export async function publishLegalVersion(input: { key: LegalKey; title: string; body: string; note: string | null; material: boolean; actorUserId: string }) {
  return db.transaction(async (tx) => {
    // Sperre pro Dokument, damit zwei gleichzeitige Veröffentlichungen nicht dieselbe Nummer bekommen
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"legal:" + input.key}))`);
    const cur = await getCurrentLegal(input.key, tx);
    const version = cur.version + 1;
    const [row] = await tx
      .insert(legalDocuments)
      .values({ key: input.key, version, title: input.title, body: input.body, note: input.note, material: input.material, createdBy: input.actorUserId })
      .returning();
    await audit(input.actorUserId, "legal.publish", "legal_document", row.id, { key: input.key, version, material: input.material, note: input.note }, tx);
    return row;
  });
}

/** Welche Dokumente muss diese Person nach einer wesentlichen Änderung noch bestätigen? */
export async function pendingLegalForUser(user: User, isHost: boolean, hostSince?: Date | null) {
  const keys = LEGAL_DOCS.filter((d) => d.audience === "all" || (d.audience === "hosts" && isHost)).map((d) => d.key);
  const versions = await db
    .select({ key: legalDocuments.key, version: legalDocuments.version, material: legalDocuments.material, publishedAt: legalDocuments.publishedAt })
    .from(legalDocuments)
    .where(inArray(legalDocuments.key, keys))
    .orderBy(asc(legalDocuments.version));
  if (!versions.some((v) => v.material)) return [];
  const accepted = await db.select({ key: legalAcceptances.key, version: legalAcceptances.version }).from(legalAcceptances).where(eq(legalAcceptances.userId, user.id));
  const since: Record<string, Date | undefined> = {};
  for (const k of keys) since[k] = k === "gastgeberbedingungen" ? (hostSince ?? undefined) : user.createdAt;
  return pendingLegalKeys({ keys, versions, accepted, since }).map((p) => ({ ...p, ...legalDoc(p.key)! }));
}

/** Bestätigung speichern – nur für die jeweils aktuelle Version. */
export async function acceptLegal(userId: string, key: LegalKey, version: number) {
  const cur = await getCurrentLegal(key);
  if (cur.version !== version) return { ok: false as const, error: "outdated" };
  await db.insert(legalAcceptances).values({ userId, key, version }).onConflictDoNothing();
  return { ok: true as const };
}

/** Bei Registrierung bzw. Gastgeber-Einreichung: aktuelle Fassungen als bestätigt vermerken. */
export async function recordCurrentAcceptances(userId: string, keys: LegalKey[], tx: DbOrTx = db) {
  for (const key of keys) {
    const cur = await getCurrentLegal(key, tx);
    await tx.insert(legalAcceptances).values({ userId, key, version: cur.version }).onConflictDoNothing();
  }
}
