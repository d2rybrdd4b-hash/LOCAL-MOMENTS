import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { and, eq, inArray, lt, or } from "drizzle-orm";
import { db, type DbOrTx } from "@/db";
import { notifications } from "@/db/schema";
import { brand, appUrl } from "@/config/brand";

export type MailInput = {
  to: string;
  type: string;
  subject: string;
  /** Absätze; Zeilen mit "→ " werden als Links/Buttons dargestellt, wenn link gesetzt */
  lines: string[];
  action?: { label: string; url: string };
  userId?: string | null;
  reservationId?: string | null;
  occurrenceId?: string | null;
  dedupeKey?: string | null;
};

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function renderMail(input: MailInput) {
  const text = [
    ...input.lines,
    ...(input.action ? ["", `${input.action.label}: ${input.action.url}`] : []),
    "",
    "—",
    `${brand.name} · ${appUrl()}`,
    "Diese E-Mail wurde automatisch versendet.",
  ].join("\n");
  const body = input.lines
    .map((l) => (l === "" ? "" : `<p style="margin:0 0 12px;line-height:1.55">${esc(l)}</p>`))
    .join("");
  const button = input.action
    ? `<p style="margin:24px 0"><a href="${esc(input.action.url)}" style="background:#24473A;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;display:inline-block">${esc(input.action.label)}</a></p><p style="font-size:12px;color:#5b655e">Falls der Button nicht funktioniert: ${esc(input.action.url)}</p>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#F7F5EF;font-family:Helvetica,Arial,sans-serif;color:#222A25">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<div style="font-family:Georgia,serif;font-size:20px;font-weight:700;color:#24473A;margin-bottom:20px">▲ ${esc(brand.name)}</div>
<div style="background:#fff;border:1px solid #E5D9C5;border-radius:16px;padding:24px">${body}${button}</div>
<p style="font-size:12px;color:#5b655e;margin-top:16px">${esc(brand.name)} · <a href="${appUrl()}" style="color:#24473A">${esc(appUrl().replace(/^https?:\/\//, ""))}</a><br>Diese E-Mail wurde automatisch versendet.</p>
</div></body></html>`;
  return { text, html };
}

/**
 * Legt eine E-Mail in der Outbox ab (innerhalb der laufenden Transaktion).
 * Der Versand erfolgt danach über deliverQueued() – so geht bei Fehlern nichts verloren.
 */
export async function queueMail(tx: DbOrTx, input: MailInput): Promise<string | null> {
  const { text, html } = renderMail(input);
  const rows = await tx
    .insert(notifications)
    .values({
      toEmail: input.to,
      type: input.type,
      subject: input.subject,
      bodyText: text,
      bodyHtml: html,
      userId: input.userId ?? null,
      reservationId: input.reservationId ?? null,
      occurrenceId: input.occurrenceId ?? null,
      dedupeKey: input.dedupeKey ?? null,
    })
    .onConflictDoNothing()
    .returning({ id: notifications.id });
  return rows[0]?.id ?? null;
}

let transporter: Transporter | null | undefined;
function getTransport() {
  if (transporter !== undefined) return transporter;
  if (!process.env.SMTP_HOST) {
    transporter = null;
    return null;
  }
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

export function mailConfigured() {
  return !!process.env.SMTP_HOST;
}

/** Versendet wartende E-Mails. Ohne SMTP werden sie ehrlich als "nur protokolliert" markiert. */
export async function deliverQueued(ids?: (string | null)[]) {
  const filterIds = ids?.filter((x): x is string => !!x);
  if (ids && (!filterIds || filterIds.length === 0)) return;
  const pending = await db
    .select()
    .from(notifications)
    .where(
      and(
        filterIds ? inArray(notifications.id, filterIds) : undefined,
        or(eq(notifications.status, "queued"), and(eq(notifications.status, "failed"), lt(notifications.attempts, 5))),
      ),
    )
    .limit(100);
  const t = getTransport();
  for (const n of pending) {
    if (!t) {
      await db.update(notifications).set({ status: "logged_only", attempts: n.attempts + 1 }).where(eq(notifications.id, n.id));
      if (process.env.NODE_ENV !== "test") {
        console.info(`[mail:nur-protokolliert] an ${n.toEmail}: ${n.subject}`);
      }
      continue;
    }
    try {
      await t.sendMail({
        from: process.env.MAIL_FROM ?? `${brand.name} <no-reply@example.org>`,
        to: n.toEmail,
        subject: n.subject,
        text: n.bodyText,
        html: n.bodyHtml ?? undefined,
      });
      await db.update(notifications).set({ status: "sent", sentAt: new Date(), attempts: n.attempts + 1, lastError: null }).where(eq(notifications.id, n.id));
    } catch (e) {
      await db
        .update(notifications)
        .set({ status: "failed", attempts: n.attempts + 1, lastError: String((e as Error).message).slice(0, 500) })
        .where(eq(notifications.id, n.id));
    }
  }
}

/** Direkt versenden (außerhalb von Transaktionen), z. B. Login-Links. */
export async function sendMailNow(input: MailInput) {
  const id = await queueMail(db, input);
  await deliverQueued([id]);
}
