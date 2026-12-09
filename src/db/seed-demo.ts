/**
 * DEMO-DATENSATZ – nur für Entwicklung, Tests und Präsentation.
 * Alle Datensätze tragen is_demo = true und lassen sich mit `npm run db:demo:remove`
 * (oder im Adminbereich) vollständig entfernen. Die Gastgeber sind frei erfunden und
 * werden auf der Plattform sichtbar als „Demo“ gekennzeichnet.
 */
import { eq, inArray, sql } from "drizzle-orm";
import type { DB } from "./index";
import {
  categories,
  hostProfiles,
  occurrences,
  offers,
  partnerLinks,
  partners,
  places,
  regions,
  reservations,
  siteSettings,
  users,
  questions,
  type OfferImage,
} from "./schema";
import { hashPassword, humanCode, randomToken, sha256 } from "../lib/crypto";
import { addDaysLocal, localParts, zonedToUtc } from "../lib/time";

export const DEMO_PASSWORD = "Demo-Allgaeu-2026";
export const DEMO_ACCOUNTS = {
  admin: "admin@demo.example.org",
  hostJohannes: "johannes@demo.example.org",
  hostStefanie: "stefanie@demo.example.org",
  hostPending: "neu@demo.example.org",
  participant: "teilnehmer@demo.example.org",
  organizer: "mia@demo.example.org",
};

const TZ = "Europe/Berlin";

type HostSeed = {
  key: string;
  email: string;
  name: string;
  displayName: string;
  companyName?: string;
  tagline: string;
  bio: string;
  specialty: string;
  place: string;
  languages: string[];
  verifiedScope: string;
  status?: "approved" | "submitted";
  header?: string;
};

const HOSTS: HostSeed[] = [
  {
    key: "johannes",
    email: DEMO_ACCOUNTS.hostJohannes,
    name: "Johannes (Demo)",
    displayName: "Johannes – Demo-Bergführer",
    tagline: "Bergführer & Allgäu-Guide",
    bio: "Fiktives Beispielprofil: Ich bin seit vielen Jahren in den Allgäuer Alpen unterwegs und zeige Gästen am liebsten die stillen Momente – wie den Sonnenaufgang am Gipfel.",
    specialty: "Geführte Wanderungen & Bergtouren",
    place: "pfronten",
    languages: ["de", "en"],
    verifiedScope: "Identität, staatlich geprüfte Bergführer-Ausbildung, Berufshaftpflichtversicherung (Demo-Prüfung)",
    header: "/demo/sonnenaufgang-gruppe.jpg",
  },
  {
    key: "stefanie",
    email: DEMO_ACCOUNTS.hostStefanie,
    name: "Stefanie (Demo)",
    displayName: "Stefanie – Demo-Sommelière",
    tagline: "Sommelière & Genuss-Guide",
    bio: "Fiktives Beispielprofil: Bei meinen Tastings lernst du Weine mit allen Sinnen kennen – persönlich, entspannt und immer mit regionalem Bezug.",
    specialty: "Weinverkostungen & Genuss",
    place: "fuessen",
    languages: ["de", "en"],
    verifiedScope: "Identität, Gewerbeanmeldung, Sommelier-Zertifikat (Demo-Prüfung)",
    header: "/demo/anstossen-abendsonne.jpg",
  },
  {
    key: "martin",
    email: "martin@demo.example.org",
    name: "Martin (Demo)",
    displayName: "Drechslerstube Martin (Demo)",
    companyName: "Drechslerstube Martin (fiktiv)",
    tagline: "Drechslermeister",
    bio: "Fiktives Beispielprofil einer kleinen Drechslerstube: Holz aus der Region, traditionelle Technik und viel Geduld für Einsteiger.",
    specialty: "Drechseln & Holzhandwerk",
    place: "seeg",
    languages: ["de"],
    verifiedScope: "Identität, Gewerbeanmeldung, Meisterbrief (Demo-Prüfung)",
  },
  {
    key: "lena",
    email: "lena@demo.example.org",
    name: "Lena (Demo)",
    displayName: "Töpferei Lena (Demo)",
    tagline: "Keramikerin",
    bio: "Fiktives Beispielprofil: In meiner Werkstatt entstehen Gebrauchskeramiken – und in kleinen Gruppen auch deine ersten eigenen Stücke.",
    specialty: "Keramik & Töpfern",
    place: "marktoberdorf",
    languages: ["de", "en"],
    verifiedScope: "Identität, Gewerbeanmeldung (Demo-Prüfung)",
    header: "/demo/keramik.jpg",
  },
  {
    key: "aylin",
    email: "aylin@demo.example.org",
    name: "Aylin (Demo)",
    displayName: "Kaffeerösterei Aylin (Demo)",
    tagline: "Röstmeisterin & Barista",
    bio: "Fiktives Beispielprofil einer kleinen Rösterei: Wir zeigen dir, wie aus einer Bohne ein richtig guter Espresso wird.",
    specialty: "Kaffee & Barista",
    place: "kempten",
    languages: ["de", "en", "tr"],
    verifiedScope: "Identität, Gewerbeanmeldung (Demo-Prüfung)",
  },
  {
    key: "tom",
    email: "tom@demo.example.org",
    name: "Tom (Demo)",
    displayName: "DJ Tom (Demo)",
    tagline: "DJ & Musikproduzent",
    bio: "Fiktives Beispielprofil: Seit über zehn Jahren hinter den Plattentellern – jetzt gebe ich mein Wissen in kleinen Workshops weiter.",
    specialty: "DJing & Musik",
    place: "kaufbeuren",
    languages: ["de", "en"],
    verifiedScope: "Identität, freiberufliche Tätigkeit (Demo-Prüfung)",
  },
  {
    key: "felix",
    email: "felix@demo.example.org",
    name: "Felix (Demo)",
    displayName: "Trailschule Felix (Demo)",
    tagline: "MTB-Trainer",
    bio: "Fiktives Beispielprofil: Lizenzierter Mountainbike-Guide – sicher, spielerisch und mit Blick auf die Natur.",
    specialty: "Mountainbike-Fahrtechnik",
    place: "schwangau",
    languages: ["de", "en"],
    verifiedScope: "Identität, MTB-Trainerlizenz, Haftpflichtversicherung (Demo-Prüfung)",
  },
  {
    key: "resi",
    email: "resi@demo.example.org",
    name: "Resi (Demo)",
    displayName: "Resis Allgäuer Küche (Demo)",
    tagline: "Köchin & Gastgeberin",
    bio: "Fiktives Beispielprofil: Kässpatzen, Krautkrapfen und Dampfnudeln – ich koche mit dir wie bei der Oma, nur mit etwas mehr Erklärung.",
    specialty: "Allgäuer Küche",
    place: "lengenwang",
    languages: ["de"],
    verifiedScope: "Identität, Gewerbeanmeldung, Hygieneschulung (Demo-Prüfung)",
    header: "/demo/berghuette.jpg",
  },
  {
    key: "pending",
    email: DEMO_ACCOUNTS.hostPending,
    name: "Verena (Demo)",
    displayName: "Kräuterwerkstatt Verena (Demo)",
    tagline: "Kräuterpädagogin",
    bio: "Fiktives Beispielprofil – Bewerbung wartet auf Prüfung durch die Administration.",
    specialty: "Kräuter & Natur",
    place: "pfronten",
    languages: ["de"],
    verifiedScope: "",
    status: "submitted",
  },
];

type OccSeed = {
  day: number; // Tage ab heute
  time: string;
  min?: number;
  max: number;
  booked?: number; // aktive Plätze (Demo-Reservierungen)
  guaranteed?: boolean;
  cancelled?: string;
  confirmed?: boolean;
};

type OfferSeed = {
  slug: string;
  type: "experience" | "meetup";
  host?: string; // HostSeed.key
  organizer?: string; // E-Mail eines privaten Organisators
  category: string;
  place: string;
  title: string;
  short: string;
  description: string;
  price: number; // Cent
  images: OfferImage[];
  meetingPoint: string;
  address?: string;
  lat: number;
  lng: number;
  setting: "indoor" | "outdoor" | "mixed";
  duration: number;
  difficulty?: "easy" | "medium" | "hard";
  minAge?: number;
  included?: string[];
  bring?: string[];
  requirements?: string;
  family?: boolean;
  rain?: boolean;
  ownCosts?: string;
  status?: "published" | "pending_review";
  dates: OccSeed[];
};

const PAY = "Barzahlung oder EC-Karte direkt vor Ort beim Veranstalter. Eine Rechnung stellt der Veranstalter auf Wunsch aus.";
const CANCEL = "Kostenfreie Stornierung bis 48 Stunden vor Beginn über deinen Reservierungslink. Bei späterer Absage oder Nichterscheinen behält sich der Veranstalter vor, 50 % des Preises zu verlangen.";

const OFFERS: OfferSeed[] = [
  {
    slug: "sonnenaufgangswanderung-pfronten",
    type: "experience",
    host: "johannes",
    category: "wandern-berge",
    place: "pfronten",
    title: "Sonnenaufgangswanderung mit Bergführer",
    short: "Gemeinsam zum Gipfel – mit weitem Blick über die Allgäuer Alpen und Gipfelfrühstück.",
    description:
      "Erlebe das Allgäu in seinem stillsten Moment: In den frühen Morgenstunden wanderst du mit einem Bergführer auf einen aussichtsreichen Gipfel und erlebst den Sonnenaufgang über den Allgäuer Alpen.\n\nOben wartet ein einfaches Gipfelfrühstück mit regionalen Produkten. Unterwegs gibt es Wissenswertes zu Bergen, Wetter und Natur. Die Gruppe bleibt bewusst klein.",
    price: 6900,
    images: [
      { path: "/demo/sonnenaufgang-gruppe.jpg", alt: "Wandergruppe beim Sonnenaufgang mit Blick über die Berge", illustrative: true },
      { path: "/demo/sonnenaufgang-wanderin.jpg", alt: "Wanderin blickt in den Sonnenaufgang", illustrative: true },
    ],
    meetingPoint: "Wanderparkplatz Breitenbergbahn",
    address: "Achtalstraße, 87459 Pfronten",
    lat: 47.5735,
    lng: 10.5626,
    setting: "outdoor",
    duration: 270,
    difficulty: "medium",
    minAge: 12,
    included: ["Geführte Wanderung", "Regionales Gipfelfrühstück", "Sicherheitseinweisung und Tourenplanung"],
    bring: ["Feste, knöchelhohe Wanderschuhe", "Warme, wetterfeste Kleidung", "Stirnlampe", "Trinkflasche (mind. 1 l)"],
    requirements: "Trittsicherheit und Kondition für ca. 600 Höhenmeter im Aufstieg.",
    dates: [
      { day: 2, time: "04:30", min: 4, max: 12, booked: 6 },
      { day: 5, time: "04:45", min: 4, max: 12, booked: 11 },
      { day: 9, time: "05:00", min: 4, max: 12, booked: 2 },
      { day: 16, time: "05:00", min: 4, max: 12, booked: 0 },
    ],
  },
  {
    slug: "weinverkostung-vinothek-fuessen",
    type: "experience",
    host: "stefanie",
    category: "wein-getraenke",
    place: "fuessen",
    title: "Weinabend in der Vinothek",
    short: "Sechs ausgewählte Weine, regionale Käsebegleitung und viel Wissenswertes – in kleiner Runde.",
    description:
      "Ein entspannter Abend für alle, die Wein mit allen Sinnen entdecken möchten. Wir probieren sechs Weine aus kleinen Weingütern, sprechen über Rebsorten, Ausbau und passende Speisen – ganz ohne Fachchinesisch.\n\nDazu gibt es eine Auswahl an Käse aus der Region und frisches Brot.",
    price: 4900,
    images: [
      { path: "/demo/weinverkostung.jpg", alt: "Gäste stoßen bei einer Weinverkostung an", illustrative: true },
      { path: "/demo/wein-kaese-alpe.jpg", alt: "Rotwein und Käse auf einem Tisch im Grünen", illustrative: true },
      { path: "/demo/anstossen-abendsonne.jpg", alt: "Anstoßen in der Abendsonne", illustrative: true },
    ],
    meetingPoint: "Vinothek in der Altstadt (genaue Adresse nach Reservierung)",
    address: "Reichenstraße, 87629 Füssen",
    lat: 47.5701,
    lng: 10.6996,
    setting: "indoor",
    duration: 150,
    minAge: 18,
    included: ["Sechs Weine à 0,05 l", "Regionale Käseauswahl und Brot", "Wasser"],
    rain: true,
    dates: [
      { day: 0, time: "19:00", min: 6, max: 10, booked: 6 },
      { day: 4, time: "19:00", min: 6, max: 10, booked: 3 },
      { day: 11, time: "19:00", min: 6, max: 10, booked: 10 },
      { day: 25, time: "19:00", min: 6, max: 10, booked: 0 },
    ],
  },
  {
    slug: "drechselkurs-seeg",
    type: "experience",
    host: "martin",
    category: "handwerk-manufaktur",
    place: "seeg",
    title: "Drechselkurs für Einsteiger",
    short: "Drechsle deine eigene Holzschale aus heimischem Holz – an einem Samstag in der Werkstatt.",
    description:
      "In diesem Einsteigerkurs lernst du die Grundlagen des Drechselns: Holzauswahl, Werkzeugführung, Sicherheit an der Maschine. Am Ende nimmst du deine selbst gedrechselte Schale mit nach Hause.\n\nMaximal sechs Teilnehmende, damit jede und jeder an einer eigenen Drechselbank arbeiten kann.",
    price: 7900,
    images: [{ path: "illustration:drechseln", alt: "Illustration: Drechseln", illustrative: true }],
    meetingPoint: "Werkstatt am Ortsrand (Adresse in der Bestätigung)",
    address: "87637 Seeg",
    lat: 47.6545,
    lng: 10.6102,
    setting: "indoor",
    duration: 300,
    difficulty: "easy",
    minAge: 14,
    included: ["Holz und Material", "Nutzung von Maschinen und Werkzeug", "Schutzbrille", "Kaffee und Brotzeit"],
    bring: ["Feste Schuhe", "Eng anliegende Kleidung"],
    rain: true,
    dates: [
      { day: 3, time: "10:00", min: 3, max: 6, booked: 4 },
      { day: 17, time: "10:00", min: 3, max: 6, booked: 1 },
    ],
  },
  {
    slug: "keramik-workshop-marktoberdorf",
    type: "experience",
    host: "lena",
    category: "kreativitaet-kunst",
    place: "marktoberdorf",
    title: "Keramik-Workshop an der Töpferscheibe",
    short: "Töpfern, gestalten, abschalten – erste Gefäße an der Scheibe drehen.",
    description:
      "Einmal selbst an der Töpferscheibe sitzen: Wir zentrieren den Ton, ziehen erste Wände hoch und formen kleine Becher oder Schalen. Die Stücke werden anschließend gebrannt und können nach ca. drei Wochen abgeholt werden.",
    price: 5900,
    images: [{ path: "/demo/keramik.jpg", alt: "Hände formen eine Schale an der Töpferscheibe", illustrative: true }],
    meetingPoint: "Töpferwerkstatt in der Innenstadt",
    address: "87616 Marktoberdorf",
    lat: 47.7782,
    lng: 10.6185,
    setting: "indoor",
    duration: 180,
    minAge: 12,
    included: ["Ton und Glasur", "Brennen der Werkstücke", "Schürze"],
    bring: ["Kleidung, die schmutzig werden darf"],
    rain: true,
    family: true,
    dates: [
      { day: 1, time: "17:30", min: 3, max: 8, booked: 5 },
      { day: 6, time: "10:00", min: 3, max: 8, booked: 8 },
      { day: 13, time: "10:00", min: 3, max: 8, booked: 2 },
    ],
  },
  {
    slug: "barista-kurs-kempten",
    type: "experience",
    host: "aylin",
    category: "genuss-kulinarik",
    place: "kempten",
    title: "Barista-Kurs: Espresso & Milchschaum",
    short: "Vom Mahlgrad bis zur Latte-Art – Kaffee verstehen und besser zubereiten.",
    description:
      "In zwei Stunden lernst du, worauf es bei einem guten Espresso ankommt: Bohne, Mahlgrad, Dosierung, Extraktion. Danach üben wir Milchschaum und erste Latte-Art-Motive an der Siebträgermaschine.",
    price: 3900,
    images: [{ path: "illustration:barista", alt: "Illustration: Kaffee und Barista", illustrative: true }],
    meetingPoint: "Rösterei in der Altstadt",
    address: "87435 Kempten (Allgäu)",
    lat: 47.7259,
    lng: 10.3152,
    setting: "indoor",
    duration: 120,
    included: ["Alle Getränke im Kurs", "Kleine Tüte Kaffee zum Mitnehmen"],
    rain: true,
    dates: [
      { day: 0, time: "18:00", min: 2, max: 6, booked: 2, guaranteed: true },
      { day: 7, time: "18:00", min: 2, max: 6, booked: 0, guaranteed: true },
      { day: 14, time: "10:30", min: 2, max: 6, booked: 0, guaranteed: true },
    ],
  },
  {
    slug: "dj-workshop-kaufbeuren",
    type: "experience",
    host: "tom",
    category: "musik-kultur",
    place: "kaufbeuren",
    title: "DJ-Workshop für Einsteiger",
    short: "Beatmatching, Übergänge und Set-Aufbau – an echtem Equipment.",
    description:
      "Du wolltest schon immer wissen, wie ein DJ-Set funktioniert? In diesem Workshop lernst du an Controllern und Plattenspielern die Grundlagen: Takt erkennen, Beatmatching, EQ und saubere Übergänge.",
    price: 4900,
    images: [{ path: "illustration:dj", alt: "Illustration: DJ-Pult", illustrative: true }],
    meetingPoint: "Musikstudio in der Innenstadt",
    address: "87600 Kaufbeuren",
    lat: 47.8805,
    lng: 10.6215,
    setting: "indoor",
    duration: 180,
    minAge: 14,
    included: ["Nutzung des Equipments", "Kopfhörer", "Getränke"],
    rain: true,
    dates: [
      { day: 5, time: "14:00", min: 3, max: 6, booked: 1, cancelled: "Krankheitsbedingt muss der Workshop leider entfallen. Ein Ersatztermin folgt." },
      { day: 12, time: "14:00", min: 3, max: 6, booked: 3 },
    ],
  },
  {
    slug: "mtb-fahrtechnik-schwangau",
    type: "experience",
    host: "felix",
    category: "sport-bewegung",
    place: "schwangau",
    title: "Mountainbike-Fahrtechnikkurs",
    short: "Sicherer auf dem Trail: Bremsen, Kurven, Wurzeln und Stufen.",
    description:
      "Ein Kurs für alle, die sich auf dem Mountainbike sicherer fühlen möchten. Auf einem abgesperrten Übungsgelände und leichten Trails üben wir Grundposition, Bremstechnik, Kurvenfahren und das Überwinden kleiner Hindernisse.",
    price: 8900,
    images: [{ path: "illustration:mtb", alt: "Illustration: Mountainbike", illustrative: true }],
    meetingPoint: "Parkplatz Tegelbergbahn",
    address: "Tegelbergstraße, 87645 Schwangau",
    lat: 47.5735,
    lng: 10.7462,
    setting: "outdoor",
    duration: 240,
    difficulty: "medium",
    minAge: 14,
    included: ["Trainerbegleitung", "Leih-Protektoren auf Anfrage"],
    bring: ["Funktionstüchtiges Mountainbike", "Helm (Pflicht)", "Handschuhe", "Trinkflasche"],
    requirements: "Grundlegende Radbeherrschung.",
    dates: [
      { day: 6, time: "09:30", min: 4, max: 8, booked: 4, confirmed: true },
      { day: 20, time: "09:30", min: 4, max: 8, booked: 0 },
    ],
  },
  {
    slug: "allgaeuer-kochkurs-lengenwang",
    type: "experience",
    host: "resi",
    category: "genuss-kulinarik",
    place: "lengenwang",
    title: "Allgäuer Kochkurs: Kässpatzen & Co.",
    short: "Traditionell kochen, gemeinsam essen – Allgäuer Küche zum Mitmachen.",
    description:
      "Wir schaben Spätzle von Hand, schmelzen Bergkäse und rösten Zwiebeln, bis die ganze Küche duftet. Zum Abschluss sitzen alle gemeinsam am großen Tisch. Rezepte zum Mitnehmen inklusive.",
    price: 6900,
    images: [{ path: "/demo/berghuette.jpg", alt: "Holzhaus in grüner Berglandschaft", illustrative: true }],
    meetingPoint: "Landküche am Dorfplatz",
    address: "87663 Lengenwang",
    lat: 47.6975,
    lng: 10.6041,
    setting: "indoor",
    duration: 210,
    included: ["Alle Zutaten", "Gemeinsames Essen", "Getränke zum Essen", "Rezeptheft"],
    rain: true,
    family: true,
    dates: [
      { day: 3, time: "17:00", min: 5, max: 10, booked: 7 },
      { day: 10, time: "17:00", min: 5, max: 10, booked: 2 },
    ],
  },
  {
    slug: "brettspielabend-kempten",
    type: "meetup",
    organizer: DEMO_ACCOUNTS.organizer,
    category: "spiele-gemeinschaft",
    place: "kempten",
    title: "Brettspielabend für alle",
    short: "Neue Leute kennenlernen bei Carcassonne, Codenames & Co. – Anfänger willkommen.",
    description:
      "Wir treffen uns jeden zweiten Donnerstag zum Spielen. Ich bringe ein paar Spiele mit, gerne kannst du deine Lieblingsspiele mitbringen. Ob neu in Kempten oder schon immer hier – einfach vorbeikommen.",
    price: 0,
    images: [{ path: "illustration:brettspiel", alt: "Illustration: Brettspiele", illustrative: true }],
    meetingPoint: "Café am Rathausplatz (Nebenraum)",
    lat: 47.7268,
    lng: 10.3165,
    setting: "indoor",
    duration: 180,
    ownCosts: "Getränke bezahlt jede Person selbst im Café.",
    rain: true,
    dates: [
      { day: 1, time: "19:00", max: 12, booked: 5 },
      { day: 15, time: "19:00", max: 12, booked: 0 },
    ],
  },
  {
    slug: "familientreff-marktoberdorf",
    type: "meetup",
    organizer: DEMO_ACCOUNTS.organizer,
    category: "familie-kinder",
    place: "marktoberdorf",
    title: "Familientreff am Spielplatz",
    short: "Neu in der Gegend? Familien treffen sich zum Spielen, Ratschen und Vernetzen.",
    description:
      "Ein lockerer Treff für Eltern mit Kindern (ca. 1–8 Jahre). Die Kinder spielen, die Großen tauschen Tipps aus. Bei Regen verschieben wir – Info kommt per E-Mail.",
    price: 0,
    images: [{ path: "illustration:familie", alt: "Illustration: Familientreff", illustrative: true }],
    meetingPoint: "Spielplatz im Stadtpark, Eingang Nord",
    lat: 47.7795,
    lng: 10.6132,
    setting: "outdoor",
    duration: 120,
    family: true,
    ownCosts: "Keine. Snacks gerne zum Teilen mitbringen.",
    dates: [
      { day: 2, time: "15:00", max: 15, booked: 4 },
      { day: 9, time: "15:00", max: 15, booked: 0 },
    ],
  },
  {
    slug: "spaziergang-lechfall-fuessen",
    type: "meetup",
    organizer: DEMO_ACCOUNTS.participant,
    category: "wandern-berge",
    place: "fuessen",
    title: "Gemeinsamer Spaziergang zum Lechfall",
    short: "Eine gemütliche Runde am Lech – zum Reden, Durchatmen und Kennenlernen.",
    description: "Ganz entspannt in etwa 90 Minuten vom Füssener Bahnhof zum Lechfall und zurück. Gutes Tempo für alle, auch mit Kinderwagen möglich.",
    price: 0,
    images: [{ path: "/demo/wanderin-portrait.jpg", alt: "Lachende Frau mit Rucksack in den Bergen", illustrative: true }],
    meetingPoint: "Vorplatz Bahnhof Füssen",
    lat: 47.5688,
    lng: 10.7019,
    setting: "outdoor",
    duration: 90,
    difficulty: "easy",
    family: true,
    ownCosts: "Keine.",
    dates: [
      { day: 0, time: "17:00", max: 10, booked: 3 },
      { day: 7, time: "10:00", max: 10, booked: 1 },
    ],
  },
  {
    slug: "volleyball-schwangau",
    type: "meetup",
    organizer: DEMO_ACCOUNTS.organizer,
    category: "sport-bewegung",
    place: "schwangau",
    title: "Volleyball am Forggensee",
    short: "Lockeres Beachvolleyball – alle Spielstärken, Hauptsache Spaß.",
    description: "Wir spielen gemischte Teams, wechseln oft durch und machen zwischendurch Pause am See. Ball ist vorhanden.",
    price: 0,
    images: [{ path: "illustration:volleyball", alt: "Illustration: Volleyball", illustrative: true }],
    meetingPoint: "Beachvolleyballfeld am Forggensee-Ufer",
    lat: 47.5955,
    lng: 10.7268,
    setting: "outdoor",
    duration: 120,
    ownCosts: "Keine.",
    dates: [
      { day: 4, time: "18:00", max: 12, booked: 9 },
      { day: 11, time: "18:00", max: 12, booked: 0 },
    ],
  },
  {
    slug: "kraeuterwanderung-pfronten",
    type: "experience",
    host: "johannes",
    category: "natur-abenteuer",
    place: "pfronten",
    title: "Kräuterwanderung mit Kräutersalz",
    short: "Heimische Kräuter erkennen und zu einem kleinen Kräutersalz verarbeiten.",
    description: "Eingereicht zur Prüfung – Beispiel für den Freigabeprozess im Adminbereich.",
    price: 5900,
    images: [{ path: "/demo/kraeuterwanderung.jpg", alt: "Hand pflückt Kräuter auf einer Blumenwiese", illustrative: true }],
    meetingPoint: "Kurhaus Pfronten",
    lat: 47.5859,
    lng: 10.5519,
    setting: "outdoor",
    duration: 180,
    difficulty: "easy",
    family: true,
    status: "pending_review",
    dates: [{ day: 8, time: "09:30", min: 4, max: 10 }],
  },
];

const FIRST = ["Anna", "Ben", "Clara", "David", "Eva", "Finn", "Greta", "Hannes", "Ida", "Jakob", "Klara", "Luis", "Marie", "Noah", "Olivia", "Paul"];

export async function removeDemo(db: DB) {
  await db.transaction(async (tx) => {
    // Auch Angebote, die (z. B. beim Ausprobieren) mit Demo-Konten angelegt wurden
    const demoOffers = await tx
      .select({ id: offers.id })
      .from(offers)
      .where(sql`${offers.isDemo} = true or ${offers.ownerUserId} in (select id from users where is_demo = true)`);
    if (demoOffers.length) await tx.delete(offers).where(inArray(offers.id, demoOffers.map((o) => o.id)));
    await tx.delete(partners).where(eq(partners.isDemo, true));
    await tx.delete(hostProfiles).where(sql`${hostProfiles.isDemo} = true or ${hostProfiles.userId} in (select id from users where is_demo = true)`);
    // Benutzer zuletzt: zuvor alle Verweise auf Demo-Benutzer lösen
    const demoUsers = await tx.select({ id: users.id }).from(users).where(eq(users.isDemo, true));
    if (demoUsers.length) {
      const ids = demoUsers.map((u) => u.id);
      await tx.execute(sql`update host_profiles set approved_by = null where approved_by in ${ids}`);
      await tx.execute(sql`update host_documents set reviewed_by = null where reviewed_by in ${ids}`);
      await tx.execute(sql`update reports set handled_by = null where handled_by in ${ids}`);
      await tx.delete(users).where(inArray(users.id, ids));
    }
    await tx.delete(siteSettings).where(eq(siteSettings.key, "featured_hosts"));
  });
}

export async function seedDemo(db: DB, now = new Date()) {
  await removeDemo(db);
  const [region] = await db.select().from(regions).where(eq(regions.slug, "allgaeu"));
  const allPlaces = await db.select().from(places);
  const placeBy = Object.fromEntries(allPlaces.map((p) => [p.slug, p]));
  const cats = await db.select().from(categories);
  const catBy = Object.fromEntries(cats.map((c) => [c.slug, c]));
  const pw = await hashPassword(DEMO_PASSWORD);
  const verified = new Date(now.getTime() - 30 * 86400000);

  const mkUser = async (email: string, name: string, role: "member" | "admin" = "member") => {
    const [u] = await db.insert(users).values({ email, name, passwordHash: pw, emailVerifiedAt: verified, role, isDemo: true }).returning();
    return u;
  };

  const admin = await mkUser(DEMO_ACCOUNTS.admin, "Admin (Demo)", "admin");
  const participant = await mkUser(DEMO_ACCOUNTS.participant, "Paula (Demo-Teilnehmerin)");
  const organizer = await mkUser(DEMO_ACCOUNTS.organizer, "Mia (Demo)");
  const userByEmail: Record<string, typeof admin> = {
    [participant.email]: participant,
    [organizer.email]: organizer,
  };

  const hostBy: Record<string, { id: string; userId: string; displayName: string; publicEmail: string | null }> = {};
  for (const h of HOSTS) {
    const u = await mkUser(h.email, h.name);
    userByEmail[h.email] = u;
    const approved = h.status !== "submitted";
    const [hp] = await db
      .insert(hostProfiles)
      .values({
        userId: u.id,
        slug: `${h.key}-demo`,
        kind: "professional",
        displayName: h.displayName,
        companyName: h.companyName ?? null,
        contactName: h.name,
        tagline: h.tagline,
        bio: h.bio,
        specialty: h.specialty,
        placeId: placeBy[h.place].id,
        languages: h.languages,
        publicEmail: h.email,
        headerPath: h.header ?? null,
        businessType: "gewerblich",
        status: approved ? "approved" : "submitted",
        verifiedScope: approved ? h.verifiedScope : null,
        submittedAt: verified,
        approvedAt: approved ? verified : null,
        approvedBy: approved ? admin.id : null,
        isDemo: true,
      })
      .returning();
    hostBy[h.key] = { id: hp.id, userId: u.id, displayName: hp.displayName, publicEmail: hp.publicEmail };
  }

  const today = localParts(now, TZ).date;
  let participantCounter = 0;

  for (const o of OFFERS) {
    const host = o.host ? hostBy[o.host] : null;
    const owner = host ? host.userId : userByEmail[o.organizer!].id;
    const ownerName = host ? host.displayName : Object.values(userByEmail).find((u) => u.id === owner)!.name;
    const status = o.status ?? "published";
    const [offer] = await db
      .insert(offers)
      .values({
        type: o.type,
        slug: o.slug,
        ownerUserId: owner,
        hostId: host?.id ?? null,
        regionId: region.id,
        placeId: placeBy[o.place].id,
        categoryId: catBy[o.category].id,
        title: o.title,
        shortDescription: o.short,
        description: o.description,
        priceCents: o.price,
        images: o.images,
        meetingPoint: o.meetingPoint,
        address: o.address ?? null,
        lat: o.lat,
        lng: o.lng,
        setting: o.setting,
        durationMinutes: o.duration,
        difficulty: o.difficulty ?? null,
        minAge: o.minAge ?? null,
        requirements: o.requirements ?? null,
        included: o.included ?? [],
        bring: o.bring ?? [],
        languages: o.type === "meetup" ? ["de"] : ["de", "en"],
        paymentTerms: o.price > 0 ? PAY : null,
        cancellationPolicy: o.price > 0 ? CANCEL : "Bitte melde dich über deinen Reservierungslink ab, wenn du nicht kommen kannst – so wird der Platz für andere frei.",
        weatherPolicy:
          o.setting === "outdoor"
            ? "Bei Unwetter oder Gewitterwarnung wird der Termin abgesagt oder verschoben. Du wirst rechtzeitig per E-Mail informiert."
            : null,
        ownCosts: o.ownCosts ?? null,
        familyFriendly: o.family ?? false,
        rainSuitable: o.rain ?? false,
        status,
        publishedAt: status === "published" ? verified : null,
        isDemo: true,
      })
      .returning();

    for (const d of o.dates) {
      const date = addDaysLocal(today, d.day);
      let startsAt = zonedToUtc(date, d.time, TZ);
      // "Heute"-Termine, die schon vorbei wären, auf später am Tag schieben
      if (startsAt.getTime() < now.getTime() + 60 * 60000) {
        startsAt = new Date(Math.ceil((now.getTime() + 2 * 3600000) / 3600000) * 3600000);
      }
      const endsAt = new Date(startsAt.getTime() + o.duration * 60000);
      const min = d.min ?? 1;
      const guaranteed = d.guaranteed ?? o.type === "meetup";
      const decision = guaranteed ? null : new Date(startsAt.getTime() - 48 * 3600000);
      const [occ] = await db
        .insert(occurrences)
        .values({
          offerId: offer.id,
          startsAt,
          endsAt,
          priceCents: o.price,
          minParticipants: min,
          maxParticipants: d.max,
          bookingDeadline: new Date(startsAt.getTime() - (o.type === "meetup" ? 30 : 120) * 60000),
          // Entscheidungsfrist bereits vorbei? → Termin ist schon entschieden
          decisionDeadline: decision && decision > now ? decision : decision ? new Date(Math.min(startsAt.getTime() - 3600000, now.getTime() + 3600000)) : null,
          guaranteed,
          weatherDependent: o.setting === "outdoor",
          status: d.cancelled ? "cancelled" : guaranteed || d.confirmed ? "confirmed" : "scheduled",
          confirmedAt: d.confirmed ? now : null,
          cancelledAt: d.cancelled ? now : null,
          cancelReason: d.cancelled ?? null,
          cancelledBy: d.cancelled ? "host" : null,
          minReachedAt: !guaranteed && (d.booked ?? 0) >= min ? now : null,
        })
        .returning();

      // Demo-Reservierungen in Gruppen von 1–3 Personen
      let left = d.booked ?? 0;
      while (left > 0) {
        const seats = Math.min(left, 1 + (participantCounter % 3));
        left -= seats;
        const first = FIRST[participantCounter % FIRST.length];
        participantCounter++;
        const isPaula = participantCounter % 7 === 0 && status === "published" && !d.cancelled;
        await db.insert(reservations).values({
          code: humanCode(),
          occurrenceId: occ.id,
          userId: isPaula ? participant.id : null,
          name: isPaula ? participant.name : `${first} (Demo)`,
          email: isPaula ? participant.email : `demo-teilnehmer-${participantCounter}@example.org`,
          seats,
          unitPriceCents: o.price,
          totalCents: o.price * seats,
          currency: "EUR",
          status: d.cancelled ? "cancelled" : "active",
          cancelledAt: d.cancelled ? now : null,
          cancelledBy: d.cancelled ? "host" : null,
          manageTokenHash: sha256(randomToken()),
          verifiedAt: now,
          termsAcceptedAt: now,
          snapshot: {
            offerTitle: o.title,
            offerSlug: o.slug,
            offerType: o.type,
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            timezone: TZ,
            unitPriceCents: o.price,
            currency: "EUR",
            minParticipants: min,
            maxParticipants: d.max,
            guaranteed,
            decisionDeadline: occ.decisionDeadline?.toISOString() ?? null,
            meetingPoint: o.meetingPoint,
            placeName: placeBy[o.place].name,
            hostName: ownerName,
            hostContact: host?.publicEmail ?? null,
            paymentTerms: o.price > 0 ? PAY : null,
            cancellationPolicy: o.price > 0 ? CANCEL : null,
            weatherPolicy: null,
          },
        });
      }
    }

    // Vergangener Termin für Historie & Dashboard
    if (o.slug === "weinverkostung-vinothek-fuessen") {
      const past = zonedToUtc(addDaysLocal(today, -9), "19:00", TZ);
      await db.insert(occurrences).values({
        offerId: offer.id,
        startsAt: past,
        endsAt: new Date(past.getTime() + o.duration * 60000),
        priceCents: o.price,
        minParticipants: 6,
        maxParticipants: 10,
        bookingDeadline: new Date(past.getTime() - 7200000),
        decisionDeadline: new Date(past.getTime() - 48 * 3600000),
        status: "completed",
        confirmedAt: new Date(past.getTime() - 48 * 3600000),
        completionNote: "Schöner Abend mit 8 Gästen.",
      });
    }
    if (o.slug === "brettspielabend-kempten") {
      await db.insert(questions).values({
        offerId: offer.id,
        userId: participant.id,
        body: "Kann ich auch später dazukommen, so gegen 20 Uhr?",
        answer: "Klar, wir spielen bis ca. 22 Uhr – komm einfach dazu!",
        answeredAt: now,
      });
    }
  }

  // Demo-Partner mit QR-/Empfehlungslink
  const [partner] = await db
    .insert(partners)
    .values({
      name: "Hotel Seeblick (Demo)",
      type: "hotel",
      contactName: "Rezeption (Demo)",
      contactEmail: "hotel@demo.example.org",
      placeId: placeBy["fuessen"].id,
      radiusKm: 15,
      status: "active",
      isDemo: true,
    })
    .returning();
  await db.insert(partnerLinks).values({ partnerId: partner.id, code: "seeblick-demo", label: "Rezeption & Zimmermappe", targetPath: "/erlebnisse?ort=fuessen&radius=15" });

  await db
    .insert(siteSettings)
    .values({ key: "featured_hosts", value: [hostBy.stefanie.id, hostBy.johannes.id, hostBy.lena.id, hostBy.martin.id] })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value: [hostBy.stefanie.id, hostBy.johannes.id, hostBy.lena.id, hostBy.martin.id] } });

  return { admin: admin.email };
}
