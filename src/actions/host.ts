"use server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { hostDocuments, hostProfiles, places } from "@/db/schema";
import { getHostProfileForUser, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { recordCurrentAcceptances } from "@/lib/legal";
import { notifyAdmins } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { slugify } from "@/lib/slug";
import { publicKeyFromPath, removeStored, savePrivateDocument, savePublicImage, UploadError } from "@/lib/storage";
import type { ActionState } from "@/components/action-form";

const optUrl = z
  .string()
  .trim()
  .max(200)
  .transform((v) => (v && !/^https?:\/\//.test(v) ? `https://${v}` : v))
  .pipe(z.union([z.literal(""), z.url({ error: "Bitte eine gültige Webadresse angeben." })]));

const profileSchema = z.object({
  displayName: z.string().trim().min(2, { error: "Bitte einen Namen angeben." }).max(80),
  tagline: z.string().trim().min(3, { error: "Bitte kurz beschreiben, was du machst." }).max(80),
  bio: z.string().trim().min(80, { error: "Bitte mindestens 80 Zeichen – erzähl, wer du bist und was du anbietest." }).max(1500),
  specialty: z.string().trim().max(300).optional(),
  placeId: z.uuid({ error: "Bitte einen Ort wählen." }),
  businessType: z.enum(["gewerblich", "freiberuflich", "verein"], { error: "Bitte die Art deiner Tätigkeit wählen." }),
  companyName: z.string().trim().max(120).optional(),
  website: optUrl,
  publicEmail: z.union([z.literal(""), z.email({ error: "Bitte eine gültige E-Mail angeben." })]),
  publicPhone: z.string().trim().max(40).optional(),
  languages: z.array(z.enum(["de", "en", "fr", "it"])).min(1, { error: "Mindestens eine Sprache wählen." }),
});

function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "form");
    out[k] ??= i.message;
  }
  return out;
}

/** Schritt 2: Profil anlegen oder aktualisieren. */
export async function saveHostProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser({ verified: true });
  const parsed = profileSchema.safeParse({
    displayName: fd.get("displayName"),
    tagline: fd.get("tagline"),
    bio: fd.get("bio"),
    specialty: fd.get("specialty") ?? "",
    placeId: fd.get("placeId"),
    businessType: fd.get("businessType"),
    companyName: fd.get("companyName") ?? "",
    website: fd.get("website") ?? "",
    publicEmail: String(fd.get("publicEmail") ?? "").trim(),
    publicPhone: fd.get("publicPhone") ?? "",
    languages: fd.getAll("languages"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const [place] = await db.select().from(places).where(eq(places.id, v.placeId));
  if (!place) return { errors: { placeId: "Unbekannter Ort." } };

  const existing = await getHostProfileForUser(user.id);
  const images: { avatarPath?: string; headerPath?: string } = {};
  try {
    const avatar = fd.get("avatar");
    if (avatar instanceof File && avatar.size > 0) images.avatarPath = await savePublicImage(avatar, "hosts", 600);
    const header = fd.get("header");
    if (header instanceof File && header.size > 0) images.headerPath = await savePublicImage(header, "hosts", 2000);
  } catch (e) {
    if (e instanceof UploadError) return { errors: { avatar: e.message } };
    throw e;
  }
  if ((images.avatarPath || images.headerPath) && fd.get("imageRights") !== "on") {
    for (const p of Object.values(images)) {
      const k = p && publicKeyFromPath(p);
      if (k) await removeStored("public", k);
    }
    return { errors: { imageRights: "Bitte bestätige, dass du die Rechte an den Bildern hast." } };
  }

  const values = {
    displayName: v.displayName,
    tagline: v.tagline,
    bio: v.bio,
    specialty: v.specialty || null,
    placeId: v.placeId,
    businessType: v.businessType,
    companyName: v.companyName || null,
    website: v.website || null,
    publicEmail: v.publicEmail || null,
    publicPhone: v.publicPhone || null,
    languages: v.languages,
    contactName: user.name,
    kind: "professional" as const,
    updatedAt: new Date(),
    ...images,
  };
  if (existing) {
    // Nach einer Freigabe bleibt das Profil freigegeben; Änderungen werden protokolliert.
    await db.update(hostProfiles).set(values).where(eq(hostProfiles.id, existing.id));
    if (existing.status === "approved") await audit(user.id, "host.profile.update", "host", existing.id, { fields: Object.keys(values) });
    for (const [k, p] of [["avatarPath", existing.avatarPath], ["headerPath", existing.headerPath]] as const) {
      if (images[k] && p) {
        const key = publicKeyFromPath(p);
        if (key) await removeStored("public", key);
      }
    }
  } else {
    let slug = slugify(v.displayName) || "gastgeber";
    const clash = await db.select({ id: hostProfiles.id }).from(hostProfiles).where(eq(hostProfiles.slug, slug));
    if (clash.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    await db.insert(hostProfiles).values({ ...values, userId: user.id, slug, status: "draft" });
  }
  revalidatePath("/gastgeber-werden");
  return { ok: true, message: "Profil gespeichert.", redirect: fd.get("next") === "stay" ? undefined : "/gastgeber-werden/nachweise" };
}

const DOC_TYPES = ["identity", "business_registration", "qualification", "permit", "insurance", "other"] as const;

/** Schritt 3: Nachweis hochladen (privater Speicher). */
export async function uploadHostDocument(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser({ verified: true });
  const host = await getHostProfileForUser(user.id);
  if (!host) return { message: "Bitte lege zuerst dein Profil an.", redirect: "/gastgeber-werden/profil" };
  if (!(await rateLimit(`doc:${user.id}`, 20, 3600))) return { message: "Zu viele Uploads. Bitte später erneut versuchen." };
  const type = String(fd.get("type") ?? "");
  if (!DOC_TYPES.includes(type as (typeof DOC_TYPES)[number])) return { errors: { type: "Bitte die Art des Nachweises wählen." } };
  const label = String(fd.get("label") ?? "").trim().slice(0, 120);
  const validUntil = String(fd.get("validUntil") ?? "").trim();
  if (validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(validUntil)) return { errors: { validUntil: "Ungültiges Datum." } };
  const count = await db.select({ id: hostDocuments.id }).from(hostDocuments).where(eq(hostDocuments.hostId, host.id));
  if (count.length >= 15) return { message: "Maximal 15 Nachweise. Bitte nicht mehr benötigte Dateien entfernen." };
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { errors: { file: "Bitte eine Datei auswählen." } };
  try {
    const saved = await savePrivateDocument(file, `documents/${host.id}`);
    await db.insert(hostDocuments).values({
      hostId: host.id,
      type: type as (typeof DOC_TYPES)[number],
      label: label || file.name.slice(0, 120),
      storageKey: saved.key,
      originalName: file.name.slice(0, 200),
      mimeType: saved.mime,
      sizeBytes: saved.size,
      validUntil: validUntil || null,
    });
  } catch (e) {
    if (e instanceof UploadError) return { errors: { file: e.message } };
    throw e;
  }
  revalidatePath("/gastgeber-werden/nachweise");
  return { ok: true, message: "Nachweis hochgeladen. Er ist nur für die Prüfung durch die Administration sichtbar." };
}

export async function deleteHostDocument(fd: FormData) {
  const user = await requireUser();
  const host = await getHostProfileForUser(user.id);
  const id = String(fd.get("id") ?? "");
  if (!host || !id) return;
  const [doc] = await db.select().from(hostDocuments).where(and(eq(hostDocuments.id, id), eq(hostDocuments.hostId, host.id)));
  // Bereits akzeptierte Nachweise bleiben als Prüfgrundlage erhalten
  if (!doc || doc.status === "accepted") return;
  await db.delete(hostDocuments).where(eq(hostDocuments.id, doc.id));
  await removeStored("private", doc.storageKey);
  revalidatePath("/gastgeber-werden/nachweise");
  revalidatePath("/dashboard/profil");
}

/** Schritt 4: Zur Prüfung einreichen. */
export async function submitHostProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser({ verified: true });
  const host = await getHostProfileForUser(user.id);
  if (!host) return { message: "Bitte lege zuerst dein Profil an.", redirect: "/gastgeber-werden/profil" };
  if (!["draft", "changes_requested"].includes(host.status)) return { message: "Dein Profil ist bereits eingereicht." };
  const errors: Record<string, string> = {};
  if (fd.get("terms") !== "on") errors.terms = "Bitte bestätige die Gastgeberbedingungen.";
  if (fd.get("truth") !== "on") errors.truth = "Bitte bestätige die Richtigkeit deiner Angaben.";
  const docs = await db.select().from(hostDocuments).where(and(eq(hostDocuments.hostId, host.id), ne(hostDocuments.status, "rejected")));
  if (!docs.some((d) => d.type === "identity")) errors.docs = "Es fehlt ein Identitätsnachweis.";
  else if (!docs.some((d) => d.type === "business_registration")) errors.docs = "Es fehlt ein Nachweis deiner Tätigkeit (Gewerbe, Freiberuf oder Verein).";
  if (Object.keys(errors).length) return { errors };
  await db.update(hostProfiles).set({ status: "submitted", submittedAt: new Date(), updatedAt: new Date() }).where(eq(hostProfiles.id, host.id));
  // Nachweis: welche Fassung der Gastgeberbedingungen akzeptiert wurde
  await recordCurrentAcceptances(user.id, ["gastgeberbedingungen"]);
  await audit(user.id, "host.submit", "host", host.id);
  await notifyAdmins("admin_host_submitted", `Neue Gastgeber-Bewerbung: ${host.displayName}`, [`${host.displayName} hat das Gastgeberprofil zur Prüfung eingereicht.`, `Nachweise: ${docs.length}`], `/admin/gastgeber/${host.id}`);
  revalidatePath("/gastgeber-werden");
  return { ok: true, redirect: "/gastgeber-werden/pruefung?eingereicht=1" };
}
