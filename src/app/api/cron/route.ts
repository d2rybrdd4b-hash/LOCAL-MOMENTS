import { timingSafeEqual } from "node:crypto";
import { processDeadlines } from "@/lib/booking";

/**
 * Aufgabenplaner-Endpunkt – alle 5 Minuten aufrufen (z. B. Vercel Cron, Systemd-Timer, cron-job.org).
 * Authentifizierung: Header "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const summary = await processDeadlines();
  return Response.json({ ok: true, at: new Date().toISOString(), ...summary });
}
export const POST = GET;
