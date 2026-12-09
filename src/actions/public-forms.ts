"use server";
import { z } from "zod";
import { db } from "@/db";
import { partners, reports } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { notifyAdmins } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { clientKey } from "@/lib/request";
import type { ActionState } from "@/components/action-form";

const errs = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

/** Kontaktformular: wird als E-Mail an die Administration geschickt (über die Outbox). */
export async function sendContact(_: ActionState, fd: FormData): Promise<ActionState> {
  if (fd.get("website")) return { ok: true, message: "Danke für deine Nachricht!" }; // Honeypot
  const p = z
    .object({
      name: z.string().trim().min(2, { error: "Bitte deinen Namen angeben." }).max(100),
      email: z.email({ error: "Bitte eine gültige E-Mail-Adresse angeben." }).max(200),
      topic: z.enum(["allgemein", "gastgeber", "partner", "reservierung", "datenschutz"]),
      message: z.string().trim().min(10, { error: "Bitte mindestens 10 Zeichen." }).max(3000),
    })
    .safeParse({ name: fd.get("name"), email: String(fd.get("email") ?? "").trim(), topic: fd.get("topic"), message: fd.get("message") });
  if (!p.success) return { errors: errs(p.error) };
  if (fd.get("privacy") !== "on") return { errors: { privacy: "Bitte bestätige den Datenschutzhinweis." } };
  if (!(await rateLimit(`contact:${await clientKey()}`, 5, 3600))) return { message: "Zu viele Nachrichten. Bitte versuche es später erneut." };
  await notifyAdmins("contact", `Kontaktanfrage (${p.data.topic}) von ${p.data.name}`, [`Von: ${p.data.name} <${p.data.email}>`, `Thema: ${p.data.topic}`, "", p.data.message]);
  return { ok: true, message: "Danke! Deine Nachricht ist bei uns eingegangen. Wir antworten in der Regel innerhalb von zwei Werktagen." };
}

/** Inhalte melden (Angebote, Fragen, Profile, Sonstiges). */
export async function submitReport(_: ActionState, fd: FormData): Promise<ActionState> {
  if (fd.get("website")) return { ok: true, message: "Danke für deine Meldung." };
  const user = await getCurrentUser();
  const p = z
    .object({
      targetType: z.enum(["offer", "host", "question", "other"]),
      targetId: z.string().max(80).optional(),
      reason: z.enum(["falsche_angaben", "sicherheit", "unangemessen", "betrug", "datenschutz", "sonstiges"], { error: "Bitte einen Grund wählen." }),
      message: z.string().trim().min(10, { error: "Bitte beschreibe das Problem (mind. 10 Zeichen)." }).max(3000),
      email: z.union([z.literal(""), z.email({ error: "Ungültige E-Mail-Adresse." })]),
    })
    .safeParse({ targetType: fd.get("typ") || "other", targetId: String(fd.get("id") ?? "") || undefined, reason: fd.get("reason"), message: fd.get("message"), email: String(fd.get("email") ?? "").trim() });
  if (!p.success) return { errors: errs(p.error) };
  if (!(await rateLimit(`report:${await clientKey()}`, 10, 3600))) return { message: "Zu viele Meldungen. Bitte später erneut versuchen." };
  const [r] = await db
    .insert(reports)
    .values({ targetType: p.data.targetType, targetId: p.data.targetId ?? null, reason: p.data.reason, message: p.data.message, reporterEmail: p.data.email || user?.email || null, reporterUserId: user?.id ?? null })
    .returning();
  await notifyAdmins("report_new", `Neue Meldung: ${p.data.reason}`, [`Typ: ${p.data.targetType}`, p.data.message.slice(0, 500)], `/admin/meldungen`);
  return { ok: true, message: `Danke – deine Meldung (Nr. ${r.id.slice(0, 8)}) wird von unserem Team geprüft.` };
}

/** Partner-Bewerbung (Hotels, Ferienwohnungen, Tourist-Infos). */
export async function applyPartner(_: ActionState, fd: FormData): Promise<ActionState> {
  if (fd.get("website")) return { ok: true, message: "Danke!" };
  const p = z
    .object({
      name: z.string().trim().min(2, { error: "Bitte den Namen des Betriebs angeben." }).max(120),
      type: z.enum(["hotel", "holiday_flat", "tourist_info", "camping", "municipality", "other"]),
      contactName: z.string().trim().min(2, { error: "Bitte einen Ansprechpartner angeben." }).max(120),
      contactEmail: z.email({ error: "Bitte eine gültige E-Mail-Adresse angeben." }),
      placeId: z.union([z.literal(""), z.uuid()]),
      message: z.string().trim().max(1000).optional(),
    })
    .safeParse({ name: fd.get("name"), type: fd.get("type"), contactName: fd.get("contactName"), contactEmail: String(fd.get("contactEmail") ?? "").trim(), placeId: fd.get("placeId") ?? "", message: fd.get("message") ?? "" });
  if (!p.success) return { errors: errs(p.error) };
  if (fd.get("privacy") !== "on") return { errors: { privacy: "Bitte bestätige den Datenschutzhinweis." } };
  if (!(await rateLimit(`partner:${await clientKey()}`, 3, 3600))) return { message: "Zu viele Anfragen. Bitte später erneut versuchen." };
  await db.insert(partners).values({ ...p.data, placeId: p.data.placeId || null, message: p.data.message || null, status: "applied" });
  await notifyAdmins("partner_applied", `Partner-Bewerbung: ${p.data.name}`, [`${p.data.contactName} <${p.data.contactEmail}>`, p.data.message ?? ""], "/admin/partner");
  return { ok: true, message: "Danke! Wir melden uns per E-Mail mit deinem persönlichen Link und QR-Code." };
}
