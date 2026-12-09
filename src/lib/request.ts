import "server-only";
import { headers } from "next/headers";
import { hmac } from "./crypto";

/** Gehashte Client-IP (nie im Klartext gespeichert). */
export async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  return hmac(ip);
}
