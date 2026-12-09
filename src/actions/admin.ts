"use server";
import { and, eq, gt, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { categories, hostDocuments, hostProfiles, notifications, occurrences, offers, partnerLinks, partners, places, questions, reports, siteSettings, users } from "@/db/schema";
import { removeDemo } from "@/db/seed-demo";
import { requireAdmin, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { cancelOccurrence } from "@/lib/booking";
import { deliverQueued, queueMail } from "@/lib/mail";
import { slugify } from "@/lib/slug";
import { appUrl } from "@/config/brand";
import type { ActionState } from "@/components/action-form";

/** Nur Administratoren (nicht Moderatoren). */
async function requireFullAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/admin?fehler=rechte");
  return u;
}
const uuid = (v: FormDataEntryValue | null) => (z.uuid().safeParse(String(v ?? "")).success ? String(v) : null);
const text = (v: FormDataEntryValue | null, max = 1000) => String(v ?? "").trim().slice(0, max);

async function mailUser(userId: string, type: string, subject: string, lines: string[], action?: { label: string; url: string }) {
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  if (!u) return;
  const id = await queueMail(db, { to: u.email, userId: u.id, type, subject, lines: [`Hallo ${u.name.split(" ")[0]},`, ...lines], action });
  await deliverQueued([id]);
}

// ── Gastgeber ───────────────────────────────────────────────────────────────
export async function reviewHost(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = uuid(fd.get("id"));
  const decision = String(fd.get("decision") ?? "");
  const note = text(fd.get("note"));
  const scope = text(fd.get("verifiedScope"), 300);
  if (!id || !["approve", "changes", "reject", "suspend"].includes(decision)) return { message: "Ungültige Anfrage." };
  const [host] = await db.select().from(hostProfiles).where(eq(hostProfiles.id, id));
  if (!host) return { message: "Gastgeber nicht gefunden." };
  if (decision === "approve" && scope.length < 5) return { errors: { verifiedScope: "Bitte angeben, was geprüft wurde (wird öffentlich angezeigt)." } };
  if (decision !== "approve" && note.length < 10) return { errors: { note: "Bitte eine Begründung bzw. Hinweise (mind. 10 Zeichen) angeben." } };
  if (decision === "approve") {
    const docs = await db.select().from(hostDocuments).where(eq(hostDocuments.hostId, id));
    if (!docs.some((d) => d.status === "accepted")) return { message: "Bitte zuerst mindestens einen Nachweis prüfen und akzeptieren." };
  }
  const now = new Date();
  const status = ({ approve: "approved", changes: "changes_requested", reject: "rejected", suspend: "suspended" } as const)[decision as "approve"];
  await db
    .update(hostProfiles)
    .set({ status, reviewNote: note || null, verifiedScope: decision === "approve" ? scope : host.verifiedScope, approvedAt: decision === "approve" ? now : host.approvedAt, approvedBy: decision === "approve" ? admin.id : host.approvedBy, updatedAt: now })
    .where(eq(hostProfiles.id, id));
  let cancelled = 0;
  if (decision === "suspend") {
    // Gesperrte Gastgeber: Angebote sperren, kommende Termine mit Benachrichtigung absagen
    const own = await db.select().from(offers).where(and(eq(offers.hostId, id), inArray(offers.status, ["published", "pending_review"])));
    for (const o of own) {
      await db.update(offers).set({ status: "suspended", reviewNote: note, updatedAt: now }).where(eq(offers.id, o.id));
      const occs = await db.select().from(occurrences).where(and(eq(occurrences.offerId, o.id), gt(occurrences.startsAt, now), inArray(occurrences.status, ["scheduled", "confirmed"])));
      for (const occ of occs) {
        const r = await cancelOccurrence(occ.id, { userId: admin.id, as: "admin" }, `Der Termin entfällt, weil das Angebot derzeit nicht verfügbar ist. ${note}`.slice(0, 500));
        if (r.ok) cancelled++;
      }
    }
  }
  await audit(admin.id, `host.${decision}`, "host", id, { note, scope, cancelledOccurrences: cancelled });
  const msg = {
    approve: ["Dein Gastgeberprofil wurde freigegeben. Du kannst jetzt Erlebnisse veröffentlichen.", `Öffentlich angezeigter Prüfumfang: ${scope}`],
    changes: ["Wir benötigen noch Ergänzungen zu deinem Gastgeberprofil:", note],
    reject: ["Dein Gastgeberprofil konnte leider nicht freigegeben werden.", `Begründung: ${note}`],
    suspend: ["Dein Gastgeberprofil wurde vorübergehend gesperrt.", `Begründung: ${note}`, cancelled ? `${cancelled} kommende Termine wurden abgesagt und die Teilnehmenden informiert.` : ""].filter(Boolean),
  }[decision as "approve"];
  await mailUser(host.userId, `host_${decision}`, decision === "approve" ? "Willkommen als Gastgeber!" : "Neuigkeiten zu deinem Gastgeberprofil", msg, { label: "Zum Gastgeber-Bereich", url: appUrl(decision === "changes" ? "/gastgeber-werden" : "/dashboard") });
  revalidatePath("/admin/gastgeber");
  return { ok: true, message: "Entscheidung gespeichert. Der Gastgeber wurde per E-Mail informiert." };
}

export async function reviewDocument(fd: FormData) {
  const admin = await requireAdmin();
  const id = uuid(fd.get("id"));
  const status = String(fd.get("status"));
  if (!id || !["accepted", "rejected", "pending"].includes(status)) return;
  const [doc] = await db.select().from(hostDocuments).where(eq(hostDocuments.id, id));
  if (!doc) return;
  await db
    .update(hostDocuments)
    .set({ status: status as "accepted", reviewNote: text(fd.get("note"), 300) || null, reviewedBy: admin.id, reviewedAt: new Date() })
    .where(eq(hostDocuments.id, id));
  await audit(admin.id, `document.${status}`, "host_document", id, { hostId: doc.hostId });
  revalidatePath(`/admin/gastgeber/${doc.hostId}`);
}

// ── Angebote ────────────────────────────────────────────────────────────────
export async function reviewOffer(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = uuid(fd.get("id"));
  const decision = String(fd.get("decision") ?? "");
  const note = text(fd.get("note"));
  if (!id || !["publish", "changes", "reject", "suspend"].includes(decision)) return { message: "Ungültige Anfrage." };
  const [offer] = await db.select().from(offers).where(eq(offers.id, id));
  if (!offer) return { message: "Angebot nicht gefunden." };
  if (decision !== "publish" && note.length < 10) return { errors: { note: "Bitte eine Begründung (mind. 10 Zeichen) angeben." } };
  if (decision === "publish") {
    if (offer.type === "experience") {
      const [host] = offer.hostId ? await db.select().from(hostProfiles).where(eq(hostProfiles.id, offer.hostId)) : [];
      if (!host || host.status !== "approved") return { message: "Das Gastgeberprofil ist noch nicht freigegeben. Bitte zuerst den Gastgeber prüfen." };
      const [cat] = await db.select().from(categories).where(eq(categories.id, offer.categoryId));
      if (cat?.requiresProfessional && fd.get("qualified") !== "on") return { errors: { qualified: `„${cat.nameDe}“ erfordert eine geprüfte Qualifikation. Bitte bestätigen.` } };
    }
    if (offer.priceCents > 0 && offer.type === "meetup") return { message: "Treffen müssen kostenlos sein." };
  }
  const now = new Date();
  const status = ({ publish: "published", changes: "changes_requested", reject: "rejected", suspend: "suspended" } as const)[decision as "publish"];
  await db.update(offers).set({ status, reviewNote: note || null, publishedAt: decision === "publish" ? (offer.publishedAt ?? now) : offer.publishedAt, updatedAt: now }).where(eq(offers.id, id));
  let cancelled = 0;
  if (decision === "suspend" || (decision === "reject" && offer.status === "published")) {
    const occs = await db.select().from(occurrences).where(and(eq(occurrences.offerId, id), gt(occurrences.startsAt, now), inArray(occurrences.status, ["scheduled", "confirmed"])));
    for (const occ of occs) {
      const r = await cancelOccurrence(occ.id, { userId: admin.id, as: "admin" }, `Das Angebot ist derzeit nicht verfügbar. ${note}`.slice(0, 500));
      if (r.ok) cancelled++;
    }
  }
  await audit(admin.id, `offer.${decision}`, "offer", id, { note, cancelledOccurrences: cancelled });
  const subject = decision === "publish" ? `Veröffentlicht: ${offer.title}` : `Rückmeldung zu „${offer.title}“`;
  const lines = {
    publish: [`„${offer.title}“ ist jetzt öffentlich sichtbar.`, "Lege Termine an oder prüfe deine geplanten Termine im Gastgeber-Bereich."],
    changes: [`Wir bitten um Änderungen an „${offer.title}“:`, note],
    reject: [`„${offer.title}“ wurde leider nicht freigegeben.`, `Begründung: ${note}`],
    suspend: [`„${offer.title}“ wurde vorübergehend gesperrt.`, `Begründung: ${note}`, cancelled ? `${cancelled} kommende Termine wurden abgesagt; die Teilnehmenden wurden informiert.` : ""].filter(Boolean),
  }[decision as "publish"];
  await mailUser(offer.ownerUserId, `offer_${decision}`, subject, lines, { label: "Angebot öffnen", url: appUrl(`/dashboard/angebote/${offer.id}`) });
  revalidatePath("/admin/angebote");
  revalidatePath(`/erlebnis/${offer.slug}`);
  return { ok: true, message: "Entscheidung gespeichert und Anbieter informiert." };
}

// ── Meldungen & Community ───────────────────────────────────────────────────
export async function handleReport(fd: FormData) {
  const admin = await requireAdmin();
  const id = uuid(fd.get("id"));
  const status = String(fd.get("status"));
  if (!id || !["in_review", "resolved", "dismissed"].includes(status)) return;
  await db.update(reports).set({ status: status as "resolved", resolutionNote: text(fd.get("note"), 600) || null, handledBy: admin.id, handledAt: new Date() }).where(eq(reports.id, id));
  await audit(admin.id, `report.${status}`, "report", id);
  revalidatePath("/admin/meldungen");
}

export async function toggleQuestion(fd: FormData) {
  const admin = await requireAdmin();
  const id = uuid(fd.get("id"));
  if (!id) return;
  const [q] = await db.select().from(questions).where(eq(questions.id, id));
  if (!q) return;
  await db.update(questions).set({ hidden: !q.hidden }).where(eq(questions.id, id));
  await audit(admin.id, q.hidden ? "question.show" : "question.hide", "question", id);
  revalidatePath("/admin/meldungen");
}

// ── Kategorien & Orte ───────────────────────────────────────────────────────
export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireFullAdmin();
  const id = uuid(fd.get("id"));
  const nameDe = text(fd.get("nameDe"), 60);
  const nameEn = text(fd.get("nameEn"), 60);
  if (nameDe.length < 2 || nameEn.length < 2) return { errors: { nameDe: "Bitte deutschen und englischen Namen angeben." } };
  const values = {
    nameDe,
    nameEn,
    icon: text(fd.get("icon"), 40) || "sparkles",
    sortOrder: Number(fd.get("sortOrder")) || 100,
    active: fd.get("active") === "on",
    requiresProfessional: fd.get("requiresProfessional") === "on",
  };
  if (id) await db.update(categories).set(values).where(eq(categories.id, id));
  else {
    const slug = slugify(nameDe);
    const [clash] = await db.select().from(categories).where(eq(categories.slug, slug));
    if (clash) return { errors: { nameDe: "Eine Kategorie mit diesem Namen existiert bereits." } };
    await db.insert(categories).values({ ...values, slug });
  }
  await audit(admin.id, id ? "category.update" : "category.create", "category", id, values);
  revalidatePath("/admin/kategorien");
  return { ok: true, message: "Kategorie gespeichert." };
}

export async function savePlace(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireFullAdmin();
  const id = uuid(fd.get("id"));
  const name = text(fd.get("name"), 80);
  const lat = Number(String(fd.get("lat")).replace(",", "."));
  const lng = Number(String(fd.get("lng")).replace(",", "."));
  const plz = text(fd.get("postalCodes"), 200).split(/[\s,;]+/).filter((p) => /^\d{5}$/.test(p));
  if (name.length < 2) return { errors: { name: "Name fehlt." } };
  if (!(lat > 40 && lat < 56 && lng > 3 && lng < 20)) return { errors: { lat: "Koordinaten ungültig (Dezimalgrad)." } };
  const intro = text(fd.get("intro"), 600) || null;
  if (id) await db.update(places).set({ name, lat, lng, postalCodes: plz, intro }).where(eq(places.id, id));
  else {
    const regionId = String(fd.get("regionId"));
    await db.insert(places).values({ name, lat, lng, postalCodes: plz, intro, regionId, slug: slugify(name) });
  }
  await audit(admin.id, id ? "place.update" : "place.create", "place", id, { name });
  revalidatePath("/admin/orte");
  return { ok: true, message: "Ort gespeichert." };
}

// ── Startseite ──────────────────────────────────────────────────────────────
export async function saveHomepage(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireFullAdmin();
  const featured = fd.getAll("featured").map(String).filter((v) => z.uuid().safeParse(v).success).slice(0, 8);
  const theme = { title: text(fd.get("themeTitle"), 80), text: text(fd.get("themeText"), 300), href: text(fd.get("themeHref"), 200) };
  if (theme.href && !theme.href.startsWith("/")) return { errors: { themeHref: "Nur interne Links (beginnend mit /)." } };
  const upsert = (key: string, value: unknown) => db.insert(siteSettings).values({ key, value }).onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt: new Date() } });
  await upsert("featured_hosts", featured);
  if (theme.title) await upsert("seasonal_theme", theme);
  else await db.delete(siteSettings).where(eq(siteSettings.key, "seasonal_theme"));
  await audit(admin.id, "homepage.update", "settings", null, { featured: featured.length, theme: !!theme.title });
  revalidatePath("/");
  return { ok: true, message: "Startseite aktualisiert." };
}

// ── Partner ─────────────────────────────────────────────────────────────────
export async function savePartner(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireFullAdmin();
  const id = uuid(fd.get("id"));
  const status = String(fd.get("status") ?? "active");
  if (id) {
    if (!["applied", "active", "paused"].includes(status)) return { message: "Ungültiger Status." };
    await db.update(partners).set({ status: status as "active" }).where(eq(partners.id, id));
    await audit(admin.id, "partner.status", "partner", id, { status });
    revalidatePath("/admin/partner");
    return { ok: true, message: "Partner aktualisiert." };
  }
  const p = z
    .object({ name: z.string().min(2), type: z.enum(["hotel", "holiday_flat", "tourist_info", "camping", "municipality", "other"]), contactName: z.string().min(2), contactEmail: z.email() })
    .safeParse({ name: text(fd.get("name"), 120), type: fd.get("type"), contactName: text(fd.get("contactName"), 120), contactEmail: text(fd.get("contactEmail"), 200) });
  if (!p.success) return { message: "Bitte Name, Art, Ansprechpartner und E-Mail angeben." };
  const [created] = await db.insert(partners).values({ ...p.data, placeId: uuid(fd.get("placeId")), status: "active" }).returning();
  await audit(admin.id, "partner.create", "partner", created.id);
  revalidatePath("/admin/partner");
  return { ok: true, message: "Partner angelegt." };
}

export async function createPartnerLink(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireFullAdmin();
  const partnerId = uuid(fd.get("partnerId"));
  const label = text(fd.get("label"), 80);
  const target = text(fd.get("targetPath"), 200) || "/erlebnisse";
  if (!partnerId || label.length < 2) return { errors: { label: "Bitte eine Bezeichnung angeben (z. B. „Rezeption“)." } };
  if (!target.startsWith("/") || target.startsWith("//")) return { errors: { targetPath: "Nur interne Ziele (beginnend mit /)." } };
  const [partner] = await db.select().from(partners).where(eq(partners.id, partnerId));
  if (!partner) return { message: "Partner nicht gefunden." };
  let code = slugify(`${partner.name}-${label}`).slice(0, 40);
  const [clash] = await db.select().from(partnerLinks).where(eq(partnerLinks.code, code));
  if (clash) code = `${code}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(partnerLinks).values({ partnerId, code, label, targetPath: target });
  await audit(admin.id, "partner_link.create", "partner", partnerId, { code });
  revalidatePath("/admin/partner");
  return { ok: true, message: `Link /p/${code} angelegt.` };
}

export async function togglePartnerLink(fd: FormData) {
  const admin = await requireFullAdmin();
  const id = uuid(fd.get("id"));
  if (!id) return;
  const [l] = await db.select().from(partnerLinks).where(eq(partnerLinks.id, id));
  if (!l) return;
  await db.update(partnerLinks).set({ active: !l.active }).where(eq(partnerLinks.id, id));
  await audit(admin.id, l.active ? "partner_link.disable" : "partner_link.enable", "partner_link", id);
  revalidatePath("/admin/partner");
}

// ── Benutzer ────────────────────────────────────────────────────────────────
export async function updateUser(fd: FormData) {
  const admin = await requireFullAdmin();
  const id = uuid(fd.get("id"));
  const role = String(fd.get("role"));
  const status = String(fd.get("status"));
  if (!id || id === admin.id) redirect("/admin/benutzer?fehler=selbst");
  if (!["member", "moderator", "admin"].includes(role) || !["active", "suspended"].includes(status)) return;
  await db.update(users).set({ role: role as "member", status: status as "active", updatedAt: new Date() }).where(eq(users.id, id));
  await audit(admin.id, "user.update", "user", id, { role, status });
  revalidatePath("/admin/benutzer");
}

// ── E-Mails & Demo ──────────────────────────────────────────────────────────
export async function retryMails() {
  const admin = await requireFullAdmin();
  await db.update(notifications).set({ status: "queued", attempts: 0 }).where(eq(notifications.status, "failed"));
  await deliverQueued();
  await audit(admin.id, "mail.retry", "notification", null);
  revalidatePath("/admin/emails");
}

export async function removeDemoData(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireFullAdmin();
  if (text(fd.get("confirm")) !== "DEMO ENTFERNEN") return { errors: { confirm: "Bitte genau „DEMO ENTFERNEN“ eingeben." } };
  await audit(admin.isDemo ? null : admin.id, "demo.remove", "system", null);
  await removeDemo(db);
  revalidatePath("/", "layout");
  return { ok: true, message: "Alle Demo-Daten wurden entfernt.", redirect: admin.isDemo ? "/" : "/admin?demo=entfernt" };
}
