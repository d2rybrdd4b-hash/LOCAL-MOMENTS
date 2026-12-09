"use server";
import { and, count, eq, gt, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { categories, occurrences, offers, places, reservations, type Offer } from "@/db/schema";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { parseMoneyToCents } from "@/lib/money";
import { notifyAdmins } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { slugify } from "@/lib/slug";
import { publicKeyFromPath, removeStored, savePublicImage, UploadError } from "@/lib/storage";
import { getDefaultRegion } from "@/lib/queries";
import type { ActionState } from "@/components/action-form";
import { loadOwnOffer, offerChecklist, MAX_IMAGES } from "@/lib/offers";


function errs(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split("\n")
    .map((s) => s.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 15)
    .map((s) => s.slice(0, 160));
const bool = (v: FormDataEntryValue | null) => v === "on" || v === "1";

async function uniqueSlug(title: string, placeSlug: string) {
  const base = `${slugify(title)}-${placeSlug}`.slice(0, 80);
  let slug = base;
  for (let i = 2; i < 50; i++) {
    const [x] = await db.select({ id: offers.id }).from(offers).where(eq(offers.slug, slug));
    if (!x) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

const step1 = z.object({
  title: z.string().trim().min(5, { error: "Titel: mindestens 5 Zeichen." }).max(90, { error: "Titel: höchstens 90 Zeichen." }),
  categoryId: z.uuid({ error: "Bitte eine Kategorie wählen." }),
  shortDescription: z.string().trim().min(20, { error: "Kurzbeschreibung: mindestens 20 Zeichen." }).max(160),
  description: z.string().trim().min(100, { error: "Beschreibung: mindestens 100 Zeichen." }).max(4000),
});
const step2 = z.object({
  placeId: z.uuid({ error: "Bitte einen Ort wählen." }),
  meetingPoint: z.string().trim().min(5, { error: "Bitte einen öffentlichen Treffpunkt angeben." }).max(200),
  address: z.string().trim().max(200).optional(),
  setting: z.enum(["indoor", "outdoor", "mixed"]),
  durationMinutes: z.coerce.number().int().min(15, { error: "Mindestens 15 Minuten." }).max(24 * 60, { error: "Höchstens 24 Stunden." }),
  difficulty: z.enum(["", "easy", "medium", "hard"]),
  minAge: z.union([z.literal(""), z.coerce.number().int().min(0).max(99)]),
  ageNote: z.string().trim().max(160).optional(),
  requirements: z.string().trim().max(600).optional(),
  languages: z.array(z.enum(["de", "en", "fr", "it"])).min(1, { error: "Mindestens eine Sprache." }),
  coords: z
    .string()
    .trim()
    .regex(/^$|^-?\d{1,2}\.\d+\s*,\s*-?\d{1,3}\.\d+$/, { error: "Format: 47.5696, 10.7004" })
    .optional(),
});

/**
 * Speichert einen Schritt des Angebots-Assistenten.
 * Ohne id wird (in Schritt 1) ein neuer Entwurf angelegt.
 */
export async function saveOffer(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser({ verified: true });
  if (!(await rateLimit(`offer-save:${user.id}`, 120, 3600))) return { message: "Zu viele Änderungen in kurzer Zeit. Bitte später erneut versuchen." };
  const id = String(fd.get("id") ?? "");
  const step = Number(fd.get("step") ?? 1);
  const nav = String(fd.get("nav") ?? "next");
  let offer: Offer | null = null;
  if (id) {
    offer = await loadOwnOffer(user, id);
    if (!offer) return { message: "Angebot nicht gefunden." };
    if (["suspended", "archived"].includes(offer.status)) return { message: "Dieses Angebot kann nicht mehr bearbeitet werden." };
  }
  const type = offer?.type ?? (fd.get("type") === "meetup" ? "meetup" : "experience");
  const host = type === "experience" ? await getHostProfileForUser(user.id) : null;
  if (type === "experience" && !offer && (!host || ["rejected", "suspended"].includes(host.status))) {
    return { message: "Für kostenpflichtige Erlebnisse brauchst du ein Gastgeberprofil.", redirect: "/gastgeber-werden" };
  }

  const patch: Partial<typeof offers.$inferInsert> = {};
  if (step === 1) {
    const p = step1.safeParse({ title: fd.get("title"), categoryId: fd.get("categoryId"), shortDescription: fd.get("shortDescription"), description: fd.get("description") });
    if (!p.success) return { errors: errs(p.error) };
    const [cat] = await db.select().from(categories).where(eq(categories.id, p.data.categoryId));
    if (!cat || !cat.active) return { errors: { categoryId: "Unbekannte Kategorie." } };
    if (type === "meetup" && cat.requiresProfessional)
      return { errors: { categoryId: `„${cat.nameDe}“ ist nur für geprüfte Gastgeber mit Qualifikation möglich – nicht als kostenloses Treffen.` } };
    Object.assign(patch, p.data);
  } else if (step === 2) {
    const p = step2.safeParse({
      placeId: fd.get("placeId"),
      meetingPoint: fd.get("meetingPoint"),
      address: fd.get("address") ?? "",
      setting: fd.get("setting"),
      durationMinutes: fd.get("durationMinutes"),
      difficulty: fd.get("difficulty") ?? "",
      minAge: fd.get("minAge") ?? "",
      ageNote: fd.get("ageNote") ?? "",
      requirements: fd.get("requirements") ?? "",
      languages: fd.getAll("languages"),
      coords: fd.get("coords") ?? "",
    });
    if (!p.success) return { errors: errs(p.error) };
    const [place] = await db.select().from(places).where(eq(places.id, p.data.placeId));
    if (!place) return { errors: { placeId: "Unbekannter Ort." } };
    let lat = place.lat,
      lng = place.lng;
    if (p.data.coords) {
      [lat, lng] = p.data.coords.split(",").map((s) => Number(s.trim()));
      // Treffpunkt muss in der Nähe des gewählten Orts liegen (Schutz vor Tippfehlern)
      if (Math.abs(lat - place.lat) > 0.5 || Math.abs(lng - place.lng) > 0.7) return { errors: { coords: "Die Koordinaten liegen nicht in der Nähe des gewählten Orts." } };
    }
    Object.assign(patch, {
      placeId: place.id,
      regionId: place.regionId,
      meetingPoint: p.data.meetingPoint,
      address: p.data.address || null,
      setting: p.data.setting,
      durationMinutes: p.data.durationMinutes,
      difficulty: p.data.difficulty || null,
      minAge: p.data.minAge === "" ? null : p.data.minAge,
      ageNote: p.data.ageNote || null,
      requirements: p.data.requirements || null,
      languages: p.data.languages,
      familyFriendly: bool(fd.get("familyFriendly")),
      rainSuitable: bool(fd.get("rainSuitable")),
      lat,
      lng,
    });
  } else if (step === 3) {
    const e: Record<string, string> = {};
    if (type === "experience") {
      const cents = parseMoneyToCents(String(fd.get("price") ?? ""));
      if (cents === null || cents < 100) e.price = "Bitte einen Preis ab 1 € angeben (z. B. 49 oder 49,50).";
      else if (cents > 500000) e.price = "Der Preis ist ungewöhnlich hoch – bitte prüfen.";
      const paymentTerms = String(fd.get("paymentTerms") ?? "").trim();
      if (paymentTerms.length < 5) e.paymentTerms = "Bitte angeben, wie und wann vor Ort bezahlt wird.";
      const cancellationPolicy = String(fd.get("cancellationPolicy") ?? "").trim();
      if (cancellationPolicy.length < 10) e.cancellationPolicy = "Bitte deine Stornobedingungen angeben.";
      if (Object.keys(e).length) return { errors: e };
      Object.assign(patch, { priceCents: cents!, paymentTerms: paymentTerms.slice(0, 400), cancellationPolicy: cancellationPolicy.slice(0, 800), requiresPhone: bool(fd.get("requiresPhone")) });
    } else {
      Object.assign(patch, { priceCents: 0, ownCosts: String(fd.get("ownCosts") ?? "").trim().slice(0, 300) || null, cancellationPolicy: "Bitte melde dich ab, wenn du nicht kommen kannst – so wird dein Platz frei." });
    }
    Object.assign(patch, {
      included: lines(fd.get("included")),
      bring: lines(fd.get("bring")),
      weatherPolicy: String(fd.get("weatherPolicy") ?? "").trim().slice(0, 400) || null,
      questionsEnabled: bool(fd.get("questionsEnabled")),
    });
  } else if (step === 4) {
    if (!offer) return { message: "Bitte zuerst Schritt 1 speichern." };
    const images = [...offer.images];
    const remove = new Set(fd.getAll("remove").map(String));
    const kept = images.filter((img) => !remove.has(img.path));
    for (const img of images) {
      if (remove.has(img.path)) {
        const k = publicKeyFromPath(img.path);
        if (k) await removeStored("public", k);
      }
    }
    // Alt-Texte aktualisieren
    for (const img of kept) {
      const alt = fd.get(`alt:${img.path}`);
      if (typeof alt === "string" && alt.trim()) img.alt = alt.trim().slice(0, 160);
    }
    const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length) {
      if (fd.get("imageRights") !== "on") return { errors: { imageRights: "Bitte bestätige die Bildrechte." } };
      if (kept.length + files.length > MAX_IMAGES) return { errors: { images: `Maximal ${MAX_IMAGES} Bilder.` } };
      try {
        for (const f of files) kept.push({ path: await savePublicImage(f, `offers/${offer.id}`), alt: offer.title });
      } catch (err) {
        if (err instanceof UploadError) return { errors: { images: err.message } };
        throw err;
      }
    }
    const cover = String(fd.get("cover") ?? "");
    const ci = kept.findIndex((i) => i.path === cover);
    if (ci > 0) kept.unshift(...kept.splice(ci, 1));
    patch.images = kept;
  }

  if (!offer) {
    if (step !== 1) return { message: "Bitte zuerst Schritt 1 ausfüllen." };
    const region = await getDefaultRegion();
    const defPlace = host?.placeId ? (await db.select().from(places).where(eq(places.id, host.placeId)))[0] : (await db.select().from(places).where(eq(places.regionId, region.id)).limit(1))[0];
    const [created] = await db
      .insert(offers)
      .values({
        ...(patch as Required<Pick<Offer, "title" | "categoryId" | "shortDescription" | "description">>),
        type,
        slug: await uniqueSlug(patch.title!, defPlace.slug),
        ownerUserId: user.id,
        hostId: type === "experience" ? host!.id : null,
        regionId: region.id,
        placeId: defPlace.id,
        lat: defPlace.lat,
        lng: defPlace.lng,
        meetingPoint: "",
        durationMinutes: 120,
        priceCents: 0,
        currency: region.currency,
        status: "draft",
      })
      .returning();
    revalidatePath("/dashboard");
    return { ok: true, redirect: `/dashboard/angebote/${created.id}?schritt=2` };
  }

  await db.update(offers).set({ ...patch, updatedAt: new Date() }).where(eq(offers.id, offer.id));
  if (offer.status === "published") {
    await audit(user.id, "offer.update_published", "offer", offer.id, { step, fields: Object.keys(patch) });
    revalidatePath(`/erlebnis/${offer.slug}`);
  }
  revalidatePath(`/dashboard/angebote/${offer.id}`);
  const target = nav === "stay" ? step : nav === "back" ? Math.max(1, step - 1) : Math.min(5, step + 1);
  return { ok: true, message: nav === "stay" ? "Gespeichert." : undefined, redirect: nav === "stay" ? undefined : `/dashboard/angebote/${offer.id}?schritt=${target}` };
}

/** Zur Prüfung einreichen (bzw. kostenlose Treffen erfahrener Organisatoren direkt veröffentlichen). */
export async function submitOffer(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser({ verified: true });
  const offer = await loadOwnOffer(user, String(fd.get("id") ?? ""));
  if (!offer || offer.ownerUserId !== user.id) return { message: "Angebot nicht gefunden." };
  if (!["draft", "changes_requested"].includes(offer.status)) return { message: "Das Angebot ist bereits eingereicht oder veröffentlicht." };
  const missing = offerChecklist(offer).filter((i) => !i.ok);
  if (missing.length) return { message: `Noch unvollständig: ${missing.map((m) => m.label).join(", ")}.` };
  const e: Record<string, string> = {};
  if (fd.get("rules") !== "on") e.rules = "Bitte bestätige die Richtlinien.";
  if (offer.type === "meetup" && fd.get("noncommercial") !== "on") e.noncommercial = "Bitte bestätige, dass das Treffen kostenlos und nicht kommerziell ist.";
  if (Object.keys(e).length) return { errors: e };

  let publishNow = false;
  if (offer.type === "experience") {
    const host = await getHostProfileForUser(user.id);
    if (!host || !["submitted", "approved"].includes(host.status)) return { message: "Bitte reiche zuerst dein Gastgeberprofil zur Prüfung ein.", redirect: "/gastgeber-werden" };
  } else {
    // Kostenlose Treffen: Das erste Treffen eines Kontos wird geprüft, danach direkt veröffentlicht.
    const [prev] = await db
      .select({ n: count() })
      .from(offers)
      .where(and(eq(offers.ownerUserId, user.id), eq(offers.type, "meetup"), inArray(offers.status, ["published", "archived"]), ne(offers.id, offer.id)));
    publishNow = Number(prev?.n ?? 0) > 0;
  }
  const now = new Date();
  await db
    .update(offers)
    .set(publishNow ? { status: "published", publishedAt: offer.publishedAt ?? now, updatedAt: now } : { status: "pending_review", updatedAt: now })
    .where(eq(offers.id, offer.id));
  await audit(user.id, publishNow ? "offer.publish_trusted_meetup" : "offer.submit", "offer", offer.id);
  if (!publishNow) {
    await notifyAdmins("admin_offer_submitted", `Neues Angebot zur Prüfung: ${offer.title}`, [`„${offer.title}“ wurde zur Prüfung eingereicht (${offer.type === "meetup" ? "kostenloses Treffen" : "Erlebnis"}).`], `/admin/angebote/${offer.id}`);
  }
  revalidatePath("/dashboard");
  return { ok: true, redirect: `/dashboard/angebote/${offer.id}?${publishNow ? "veroeffentlicht=1" : "eingereicht=1"}` };
}

/** Angebot duplizieren (als neuer Entwurf, ohne Termine und Bilder-Neuupload). */
export async function duplicateOffer(fd: FormData) {
  const user = await requireUser({ verified: true });
  const offer = await loadOwnOffer(user, String(fd.get("id") ?? ""));
  if (!offer || offer.ownerUserId !== user.id) redirect("/dashboard/angebote");
  const [place] = await db.select().from(places).where(eq(places.id, offer.placeId));
  const { id: _id, slug: _slug, status: _s, publishedAt: _p, reviewNote: _r, createdAt: _c, updatedAt: _u, isDemo: _d, images: _i, ...rest } = offer;
  const [copy] = await db
    .insert(offers)
    .values({ ...rest, title: `${offer.title} (Kopie)`.slice(0, 90), slug: await uniqueSlug(`${offer.title}-kopie`, place.slug), status: "draft", images: [] })
    .returning();
  redirect(`/dashboard/angebote/${copy.id}?schritt=1&kopie=1`);
}

/** Archivieren: nur möglich, wenn keine kommenden Termine mit Reservierungen offen sind. */
export async function archiveOffer(fd: FormData) {
  const user = await requireUser();
  const offer = await loadOwnOffer(user, String(fd.get("id") ?? ""));
  if (!offer) redirect("/dashboard/angebote");
  const open = await db
    .select({ id: occurrences.id })
    .from(occurrences)
    .innerJoin(reservations, eq(reservations.occurrenceId, occurrences.id))
    .where(and(eq(occurrences.offerId, offer.id), gt(occurrences.startsAt, new Date()), inArray(occurrences.status, ["scheduled", "confirmed"]), inArray(reservations.status, ["active", "pending_verification"])))
    .limit(1);
  if (open.length) redirect(`/dashboard/angebote/${offer.id}?fehler=archiv`);
  await db.update(occurrences).set({ status: "cancelled", cancelledAt: new Date(), cancelledBy: "host", cancelReason: "Angebot archiviert" }).where(and(eq(occurrences.offerId, offer.id), gt(occurrences.startsAt, new Date()), eq(occurrences.status, "scheduled")));
  await db.update(offers).set({ status: "archived", updatedAt: new Date() }).where(eq(offers.id, offer.id));
  await audit(user.id, "offer.archive", "offer", offer.id);
  revalidatePath("/dashboard");
  redirect("/dashboard/angebote?archiviert=1");
}

/** Entwurf löschen (nur ohne Termine). */
export async function deleteDraft(fd: FormData) {
  const user = await requireUser();
  const offer = await loadOwnOffer(user, String(fd.get("id") ?? ""));
  if (!offer || offer.status !== "draft") redirect("/dashboard/angebote");
  const [occ] = await db.select({ id: occurrences.id }).from(occurrences).where(eq(occurrences.offerId, offer.id)).limit(1);
  if (occ) redirect(`/dashboard/angebote/${offer.id}?fehler=termine`);
  for (const img of offer.images) {
    const k = publicKeyFromPath(img.path);
    if (k) await removeStored("public", k);
  }
  await db.delete(offers).where(eq(offers.id, offer.id));
  redirect("/dashboard/angebote?geloescht=1");
}

