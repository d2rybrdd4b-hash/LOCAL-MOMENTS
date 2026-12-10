"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { acceptLegal, getCurrentLegal, LEGAL_DOCS, legalDoc, publishLegalVersion, type LegalKey } from "@/lib/legal";
import { parseLegal } from "@/lib/legal-format";
import type { ActionState } from "@/components/action-form";

const keySchema = z.enum(LEGAL_DOCS.map((d) => d.key) as [LegalKey, ...LegalKey[]]);

/** Neue Version eines Rechtstexts veröffentlichen – nur Administratoren (nicht Moderation). */
export async function publishLegal(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireUser();
  if (admin.role !== "admin") redirect("/admin?fehler=rechte");
  const key = keySchema.safeParse(fd.get("key"));
  if (!key.success) return { message: "Unbekanntes Dokument." };
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  const body = String(fd.get("body") ?? "").replace(/\r\n?/g, "\n").trim().slice(0, 60000);
  const note = String(fd.get("note") ?? "").trim().slice(0, 300);
  const doc = legalDoc(key.data)!;
  const material = doc.audience !== null && fd.get("material") === "on";
  const errors: Record<string, string> = {};
  if (title.length < 3) errors.title = "Bitte einen Titel angeben.";
  if (body.length < 30 || !parseLegal(body).length) errors.body = "Bitte den vollständigen Text eingeben (mind. 30 Zeichen).";
  if (note.length < 5) errors.note = "Bitte kurz notieren, was sich geändert hat (für das Protokoll).";
  if (Object.keys(errors).length) return { errors };
  const cur = await getCurrentLegal(key.data);
  if (cur.body.trim() === body && cur.title === title) return { message: "Der Text ist unverändert – es wurde keine neue Version angelegt." };
  const row = await publishLegalVersion({ key: key.data, title, body, note, material, actorUserId: admin.id });
  revalidatePath(doc.path);
  revalidatePath("/admin/rechtstexte");
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `Version ${row.version} ist veröffentlicht und ab sofort unter ${doc.path} sichtbar.${material ? " Angemeldete Nutzer werden gebeten, die neue Fassung zu bestätigen." : ""}`,
  };
}

/** Bestätigung einer neuen Fassung durch die angemeldete Person. */
export async function acceptLegalVersion(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/anmelden");
  const key = keySchema.safeParse(fd.get("key"));
  const version = Number(fd.get("version"));
  if (!key.success || !Number.isInteger(version) || version < 1) return;
  await acceptLegal(user.id, key.data, version);
  revalidatePath("/", "layout");
}
