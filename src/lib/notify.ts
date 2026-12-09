import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { deliverQueued, queueMail } from "./mail";
import { appUrl } from "@/config/brand";

/** Benachrichtigt die Administration (ADMIN_NOTIFY_EMAIL oder alle Admin-Konten). */
export async function notifyAdmins(type: string, subject: string, lines: string[], path?: string) {
  const targets = process.env.ADMIN_NOTIFY_EMAIL
    ? process.env.ADMIN_NOTIFY_EMAIL.split(",").map((e) => e.trim()).filter(Boolean)
    : (await db.select({ email: users.email }).from(users).where(eq(users.role, "admin"))).map((u) => u.email);
  const ids: (string | null)[] = [];
  for (const to of targets) {
    ids.push(await queueMail(db, { to, type, subject, lines, action: path ? { label: "Im Adminbereich öffnen", url: appUrl(path) } : undefined }));
  }
  await deliverQueued(ids);
}
