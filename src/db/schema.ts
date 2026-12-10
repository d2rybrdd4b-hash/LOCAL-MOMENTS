/**
 * Datenmodell Local Moments – Phase 1 (ohne Onlinezahlung).
 *
 * Grundsätze:
 * - Angebote (offers) und konkrete Termine (occurrences) sind getrennt.
 * - Geldbeträge immer als ganzzahlige Cent-Beträge + Währungscode.
 * - Zeitpunkte immer als timestamptz (UTC); Anzeige in der Zeitzone der Region.
 * - Reservierungen speichern einen unveränderlichen Snapshot der Buchungsbedingungen.
 * - Zahlungs-/Provisions-/Sponsoring-Module sind bewusst NICHT angelegt (siehe docs/ERWEITERUNGSPLAN.md).
 */
import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  doublePrecision,
  jsonb,
  date,
  index,
  uniqueIndex,
  primaryKey,
  check,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

// ── Benutzer & Rollen ───────────────────────────────────────────────────────
export const userRole = pgEnum("user_role", ["member", "moderator", "admin"]);
export const userStatus = pgEnum("user_status", ["active", "suspended", "deleted"]);

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    role: userRole("role").notNull().default("member"),
    status: userStatus("status").notNull().default("active"),
    locale: text("locale").notNull().default("de"),
    // Wohnort nur optional und nie öffentlich
    homePlaceId: uuid("home_place_id"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("users_email_lower_idx").on(sql`lower(${t.email})`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // SHA-256 des Cookie-Tokens
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const authTokenPurpose = pgEnum("auth_token_purpose", ["verify_email", "magic_login", "password_reset"]);
export const authTokens = pgTable(
  "auth_tokens",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: authTokenPurpose("purpose").notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("auth_tokens_hash_idx").on(t.tokenHash)],
);

// ── Regionen, Orte, Kategorien ──────────────────────────────────────────────
export const regions = pgTable("regions", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  countryCode: text("country_code").notNull().default("DE"),
  timezone: text("timezone").notNull().default("Europe/Berlin"),
  currency: text("currency").notNull().default("EUR"),
  defaultLocale: text("default_locale").notNull().default("de"),
  centerLat: doublePrecision("center_lat").notNull(),
  centerLng: doublePrecision("center_lng").notNull(),
  // Kartenausschnitt für die schematische Karte
  boundsSouth: doublePrecision("bounds_south").notNull(),
  boundsWest: doublePrecision("bounds_west").notNull(),
  boundsNorth: doublePrecision("bounds_north").notNull(),
  boundsEast: doublePrecision("bounds_east").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const places = pgTable(
  "places",
  {
    id: id(),
    regionId: uuid("region_id")
      .notNull()
      .references(() => regions.id),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    postalCodes: text("postal_codes").array().notNull().default(sql`'{}'::text[]`),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    // Kurzer redaktioneller Text für die Ortsseite (gegen dünne SEO-Seiten)
    intro: text("intro"),
    createdAt: createdAt(),
  },
  (t) => [index("places_region_idx").on(t.regionId)],
);

export const categories = pgTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  nameDe: text("name_de").notNull(),
  nameEn: text("name_en").notNull(),
  icon: text("icon").notNull().default("sparkles"),
  sortOrder: integer("sort_order").notNull().default(100),
  active: boolean("active").notNull().default(true),
  // Risikoreiche Tätigkeiten (z. B. Bergführung) nur durch freigegebene professionelle Gastgeber
  requiresProfessional: boolean("requires_professional").notNull().default(false),
  createdAt: createdAt(),
});

// ── Gastgeber ───────────────────────────────────────────────────────────────
export const hostKind = pgEnum("host_kind", ["private", "professional"]);
export const hostStatus = pgEnum("host_status", [
  "draft",
  "submitted",
  "approved",
  "changes_requested",
  "rejected",
  "suspended",
]);

export const hostProfiles = pgTable(
  "host_profiles",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    kind: hostKind("kind").notNull().default("professional"),
    displayName: text("display_name").notNull(),
    companyName: text("company_name"),
    contactName: text("contact_name"),
    tagline: text("tagline"), // z. B. "Sommelière & Genuss-Guide"
    bio: text("bio"),
    specialty: text("specialty"),
    placeId: uuid("place_id").references(() => places.id),
    languages: text("languages").array().notNull().default(sql`'{de}'::text[]`),
    website: text("website"),
    publicEmail: text("public_email"),
    publicPhone: text("public_phone"),
    avatarPath: text("avatar_path"),
    headerPath: text("header_path"),
    // Gewerbe / freiberuflich – Voraussetzung für kostenpflichtige Angebote
    businessType: text("business_type"), // "gewerblich" | "freiberuflich" | null
    status: hostStatus("status").notNull().default("draft"),
    reviewNote: text("review_note"),
    // Was tatsächlich geprüft wurde – wird öffentlich exakt so angezeigt
    verifiedScope: text("verified_scope"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedBy: uuid("approved_by").references(() => users.id),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("host_profiles_status_idx").on(t.status)],
);

export const documentType = pgEnum("document_type", [
  "identity",
  "business_registration",
  "qualification",
  "permit",
  "insurance",
  "other",
]);
export const documentStatus = pgEnum("document_status", ["pending", "accepted", "rejected"]);

export const hostDocuments = pgTable(
  "host_documents",
  {
    id: id(),
    hostId: uuid("host_id")
      .notNull()
      .references(() => hostProfiles.id, { onDelete: "cascade" }),
    type: documentType("type").notNull(),
    label: text("label").notNull(),
    storageKey: text("storage_key").notNull(), // privater Speicher, nie öffentlich
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    status: documentStatus("status").notNull().default("pending"),
    validUntil: date("valid_until"),
    reviewNote: text("review_note"),
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("host_documents_host_idx").on(t.hostId)],
);

// ── Angebote & Termine ──────────────────────────────────────────────────────
export const offerType = pgEnum("offer_type", ["experience", "meetup"]);
export const offerStatus = pgEnum("offer_status", [
  "draft",
  "pending_review",
  "published",
  "changes_requested",
  "rejected",
  "suspended",
  "archived",
]);
export const setting = pgEnum("setting", ["indoor", "outdoor", "mixed"]);
export const difficulty = pgEnum("difficulty", ["easy", "medium", "hard"]);

export type OfferImage = { path: string; alt: string; illustrative?: boolean };

export const offers = pgTable(
  "offers",
  {
    id: id(),
    type: offerType("type").notNull(),
    slug: text("slug").notNull().unique(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id),
    hostId: uuid("host_id").references(() => hostProfiles.id), // nur bei "experience"
    regionId: uuid("region_id")
      .notNull()
      .references(() => regions.id),
    placeId: uuid("place_id")
      .notNull()
      .references(() => places.id),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    title: text("title").notNull(),
    shortDescription: text("short_description").notNull(),
    description: text("description").notNull(),
    // Preis-Standard für neue Termine (Cent). 0 = kostenlos
    priceCents: integer("price_cents").notNull().default(0),
    currency: text("currency").notNull().default("EUR"),
    images: jsonb("images").$type<OfferImage[]>().notNull().default([]),
    // Öffentlicher Treffpunkt – keine privaten Wohnadressen
    meetingPoint: text("meeting_point").notNull(),
    address: text("address"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    setting: setting("setting").notNull().default("outdoor"),
    durationMinutes: integer("duration_minutes").notNull(),
    difficulty: difficulty("difficulty"),
    minAge: integer("min_age"),
    ageNote: text("age_note"),
    requirements: text("requirements"),
    included: text("included").array().notNull().default(sql`'{}'::text[]`),
    bring: text("bring").array().notNull().default(sql`'{}'::text[]`),
    languages: text("languages").array().notNull().default(sql`'{de}'::text[]`),
    paymentTerms: text("payment_terms"),
    ownCosts: text("own_costs"), // bei kostenlosen Treffen: eigene Ausgaben, z. B. Verpflegung
    cancellationPolicy: text("cancellation_policy"),
    weatherPolicy: text("weather_policy"),
    familyFriendly: boolean("family_friendly").notNull().default(false),
    rainSuitable: boolean("rain_suitable").notNull().default(false),
    requiresPhone: boolean("requires_phone").notNull().default(false),
    questionsEnabled: boolean("questions_enabled").notNull().default(true),
    status: offerStatus("status").notNull().default("draft"),
    reviewNote: text("review_note"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("offers_status_idx").on(t.status),
    index("offers_owner_idx").on(t.ownerUserId),
    index("offers_place_idx").on(t.placeId),
    check("offers_price_nonneg", sql`${t.priceCents} >= 0`),
    // Kostenlose Gemeinschaftstreffen sind verpflichtend 0 €
    check("offers_meetup_free", sql`${t.type} <> 'meetup' OR ${t.priceCents} = 0`),
    check("offers_duration_pos", sql`${t.durationMinutes} > 0`),
  ],
);

export const occurrenceStatus = pgEnum("occurrence_status", ["scheduled", "confirmed", "cancelled", "completed"]);

export const occurrences = pgTable(
  "occurrences",
  {
    id: id(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    seriesId: uuid("series_id"), // gemeinsame ID bei wiederkehrenden Terminen
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    priceCents: integer("price_cents").notNull(),
    currency: text("currency").notNull().default("EUR"),
    minParticipants: integer("min_participants").notNull().default(1),
    maxParticipants: integer("max_participants").notNull(),
    bookingDeadline: timestamp("booking_deadline", { withTimezone: true }).notNull(),
    // Bis wann entschieden wird, ob der Termin stattfindet (nur wenn nicht garantiert)
    decisionDeadline: timestamp("decision_deadline", { withTimezone: true }),
    guaranteed: boolean("guaranteed").notNull().default(false),
    weatherDependent: boolean("weather_dependent").notNull().default(false),
    status: occurrenceStatus("status").notNull().default("scheduled"),
    minReachedAt: timestamp("min_reached_at", { withTimezone: true }),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelReason: text("cancel_reason"),
    cancelledBy: text("cancelled_by"), // host | system | admin
    // Durchführung dokumentieren (Gastgeber)
    completionNote: text("completion_note"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("occurrences_offer_idx").on(t.offerId),
    index("occurrences_starts_idx").on(t.startsAt),
    index("occurrences_status_idx").on(t.status),
    check("occ_min_pos", sql`${t.minParticipants} >= 1`),
    check("occ_max_ge_min", sql`${t.maxParticipants} >= ${t.minParticipants}`),
    check("occ_price_nonneg", sql`${t.priceCents} >= 0`),
    check("occ_end_after_start", sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

// ── Reservierungen ──────────────────────────────────────────────────────────
export const reservationStatus = pgEnum("reservation_status", [
  "pending_verification", // Plätze für kurze Zeit gehalten, E-Mail noch nicht bestätigt
  "active", // bestätigt (verifizierte E-Mail)
  "cancelled",
  "expired", // nicht rechtzeitig bestätigt
]);
export const attendance = pgEnum("attendance", ["unknown", "attended", "no_show"]);

export type ReservationSnapshot = {
  offerTitle: string;
  offerSlug: string;
  offerType: "experience" | "meetup";
  startsAt: string;
  endsAt: string;
  timezone: string;
  unitPriceCents: number;
  currency: string;
  minParticipants: number;
  maxParticipants: number;
  guaranteed: boolean;
  decisionDeadline: string | null;
  meetingPoint: string;
  placeName: string;
  hostName: string;
  hostContact: string | null;
  paymentTerms: string | null;
  cancellationPolicy: string | null;
  weatherPolicy: string | null;
};

export const reservations = pgTable(
  "reservations",
  {
    id: id(),
    code: text("code").notNull().unique(), // z. B. AOC-7K3P9Q
    occurrenceId: uuid("occurrence_id")
      .notNull()
      .references(() => occurrences.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    seats: integer("seats").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    currency: text("currency").notNull(),
    snapshot: jsonb("snapshot").$type<ReservationSnapshot>().notNull(),
    status: reservationStatus("status").notNull(),
    attendance: attendance("attendance").notNull().default("unknown"),
    verifyTokenHash: text("verify_token_hash"),
    manageTokenHash: text("manage_token_hash").notNull(),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledBy: text("cancelled_by"), // participant | host | system | admin
    cancelReason: text("cancel_reason"),
    termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }).notNull(),
    idempotencyKey: text("idempotency_key"),
    referralCode: text("referral_code"),
    note: text("note"), // optionale Nachricht an den Gastgeber
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("reservations_occurrence_idx").on(t.occurrenceId),
    index("reservations_email_idx").on(sql`lower(${t.email})`),
    uniqueIndex("reservations_idem_idx").on(t.idempotencyKey),
    uniqueIndex("reservations_verify_idx").on(t.verifyTokenHash),
    uniqueIndex("reservations_manage_idx").on(t.manageTokenHash),
    // Eine E-Mail-Adresse kann pro Termin nur eine offene/aktive Reservierung haben
    uniqueIndex("reservations_one_per_email_idx")
      .on(t.occurrenceId, sql`lower(${t.email})`)
      .where(sql`status in ('pending_verification','active')`),
    check("res_seats_pos", sql`${t.seats} >= 1`),
    check("res_total_consistent", sql`${t.totalCents} = ${t.unitPriceCents} * ${t.seats}`),
  ],
);

// ── Benachrichtigungen (gleichzeitig E-Mail-Outbox) ─────────────────────────
export const notificationStatus = pgEnum("notification_status", ["queued", "sent", "failed", "logged_only"]);
export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    toEmail: text("to_email").notNull(),
    type: text("type").notNull(),
    subject: text("subject").notNull(),
    bodyText: text("body_text").notNull(),
    bodyHtml: text("body_html"),
    status: notificationStatus("status").notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    reservationId: uuid("reservation_id"),
    occurrenceId: uuid("occurrence_id"),
    // Verhindert doppelte Benachrichtigungen bei wiederholten Cron-Läufen
    dedupeKey: text("dedupe_key"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("notifications_status_idx").on(t.status),
    uniqueIndex("notifications_dedupe_idx").on(t.dedupeKey),
  ],
);

// ── Community: organisatorische Fragen zu Treffen ───────────────────────────
export const questions = pgTable(
  "questions",
  {
    id: id(),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    answer: text("answer"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    hidden: boolean("hidden").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("questions_offer_idx").on(t.offerId)],
);

// ── Partner (Hotels, Tourist-Infos …) ───────────────────────────────────────
export const partnerType = pgEnum("partner_type", [
  "hotel",
  "holiday_flat",
  "tourist_info",
  "camping",
  "municipality",
  "other",
]);
export const partnerStatus = pgEnum("partner_status", ["applied", "active", "paused"]);

export const partners = pgTable("partners", {
  id: id(),
  name: text("name").notNull(),
  type: partnerType("type").notNull(),
  contactName: text("contact_name").notNull(),
  contactEmail: text("contact_email").notNull(),
  placeId: uuid("place_id").references(() => places.id),
  radiusKm: integer("radius_km").notNull().default(15),
  message: text("message"),
  status: partnerStatus("status").notNull().default("applied"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: createdAt(),
});

export const partnerLinks = pgTable("partner_links", {
  id: id(),
  partnerId: uuid("partner_id")
    .notNull()
    .references(() => partners.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  label: text("label").notNull(),
  targetPath: text("target_path").notNull(), // relative URL, z. B. /erlebnisse?ort=fuessen&radius=10
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

// Aggregierte, personenfreie Zugriffsstatistik (Partnerlinks, Herkunft)
export const visitStats = pgTable(
  "visit_stats",
  {
    day: date("day").notNull(),
    source: text("source").notNull(), // "partner:CODE" | "ref:host.tld" | "utm:xyz" | "direct"
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.source] })],
);

// ── Einwilligungen (Newsletter, getrennt von Reservierungen) ────────────────
export const consentStatus = pgEnum("consent_status", ["pending", "granted", "withdrawn"]);
export const consents = pgTable(
  "consents",
  {
    id: id(),
    email: text("email").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    purpose: text("purpose").notNull(), // "newsletter"
    status: consentStatus("status").notNull().default("pending"),
    tokenHash: text("token_hash").notNull(),
    source: text("source"),
    grantedAt: timestamp("granted_at", { withTimezone: true }),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("consents_email_purpose_idx").on(sql`lower(${t.email})`, t.purpose),
    uniqueIndex("consents_token_idx").on(t.tokenHash),
  ],
);

// ── Meldungen & Beschwerden ─────────────────────────────────────────────────
export const reportStatus = pgEnum("report_status", ["open", "in_review", "resolved", "dismissed"]);
export const reports = pgTable(
  "reports",
  {
    id: id(),
    targetType: text("target_type").notNull(), // offer | host | question | other
    targetId: text("target_id"),
    reason: text("reason").notNull(),
    message: text("message").notNull(),
    reporterEmail: text("reporter_email"),
    reporterUserId: uuid("reporter_user_id").references(() => users.id, { onDelete: "set null" }),
    status: reportStatus("status").notNull().default("open"),
    resolutionNote: text("resolution_note"),
    handledBy: uuid("handled_by").references(() => users.id),
    handledAt: timestamp("handled_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("reports_status_idx").on(t.status)],
);

// ── Administratorprotokoll ──────────────────────────────────────────────────
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    details: jsonb("details").$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

// ── Rate Limiting (instanzübergreifend über die DB) ─────────────────────────
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);

// ── Redaktionelle Einstellungen (Startseite, Saisonthema, Highlights) ───────
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: updatedAt(),
});

// ── Rechtstexte mit Versionen ───────────────────────────────────────────────
// Jede Veröffentlichung ist eine neue, unveränderliche Version. Die App zeigt immer die neueste.
// Fehlt ein Eintrag, gilt die Ausgangsfassung aus src/lib/legal.ts als Version 1.
export const legalDocuments = pgTable(
  "legal_documents",
  {
    id: id(),
    key: text("key").notNull(),
    version: integer("version").notNull(),
    title: text("title").notNull(),
    // Einfaches Textformat: "## Überschrift", "- Aufzählung", **fett**, [Link](/pfad)
    body: text("body").notNull(),
    note: text("note"),
    // Wesentliche Änderung: angemeldete Nutzer werden informiert und bestätigen die neue Fassung
    material: boolean("material").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [uniqueIndex("legal_documents_key_version_idx").on(t.key, t.version)],
);

// Nachweis, wer welche Fassung wann bestätigt hat (bleibt auch nach Kontolöschung als anonymisierter Nachweis erhalten).
export const legalAcceptances = pgTable(
  "legal_acceptances",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    version: integer("version").notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("legal_acceptances_user_key_version_idx").on(t.userId, t.key, t.version), index("legal_acceptances_key_version_idx").on(t.key, t.version)],
);

export type User = typeof users.$inferSelect;
export type HostProfile = typeof hostProfiles.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type Occurrence = typeof occurrences.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Place = typeof places.$inferSelect;
export type Region = typeof regions.$inferSelect;
export type LegalDocument = typeof legalDocuments.$inferSelect;
