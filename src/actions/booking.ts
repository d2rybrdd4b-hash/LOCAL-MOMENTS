"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { createReservation, cancelReservationByParticipant, type BookingError } from "@/lib/booking";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientKey } from "@/lib/request";

export type ReserveState =
  | { ok: true; status: "pending_verification" | "active"; code: string; email: string }
  | { ok: false; error: BookingError | "rate_limited" | "invalid"; fields?: Record<string, string> }
  | null;

const schema = z.object({
  occurrenceId: z.uuid(),
  seats: z.coerce.number().int().min(1).max(10),
  name: z.string().trim().min(2, "Bitte gib deinen Namen an.").max(100),
  email: z.email("Bitte gib eine gültige E-Mail-Adresse an.").max(200),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[+0-9 ()/-]*$/, "Bitte nur Ziffern, Leerzeichen und + verwenden.")
    .optional(),
  note: z.string().trim().max(500).optional(),
  acceptTerms: z.literal("on", { error: "Bitte bestätige die Bedingungen." }),
  idempotencyKey: z.string().min(8).max(64),
});

export async function reserve(_: ReserveState, fd: FormData): Promise<ReserveState> {
  if (fd.get("company")) return { ok: false, error: "invalid" }; // Honeypot gegen Bots
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] = i.message;
    return { ok: false, error: "invalid", fields };
  }
  const d = parsed.data;
  const ip = await clientKey();
  if (!(await rateLimit(`res:ip:${ip}`, 20, 3600)) || !(await rateLimit(`res:mail:${d.email.toLowerCase()}`, 8, 3600))) {
    return { ok: false, error: "rate_limited" };
  }
  const user = await getCurrentUser();
  const r = await createReservation({
    occurrenceId: d.occurrenceId,
    seats: d.seats,
    name: d.name,
    email: d.email,
    phone: d.phone || null,
    note: d.note || null,
    acceptTerms: true,
    idempotencyKey: d.idempotencyKey,
    user: user ? { id: user.id, email: user.email, emailVerifiedAt: user.emailVerifiedAt } : null,
  });
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true, status: r.status, code: r.code, email: d.email };
}

export async function cancelByLink(fd: FormData) {
  const id = String(fd.get("reservationId") ?? "");
  const token = String(fd.get("token") ?? "");
  const code = String(fd.get("code") ?? "");
  const r = await cancelReservationByParticipant(id, { manageToken: token });
  redirect(`/reservierung/${encodeURIComponent(code)}?t=${encodeURIComponent(token)}&storniert=${r.ok ? "1" : "0"}`);
}

export async function cancelByAccount(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/anmelden");
  const r = await cancelReservationByParticipant(String(fd.get("reservationId") ?? ""), { userId: user.id });
  redirect(`/konto?storniert=${r.ok ? "1" : "0"}#reservierungen`);
}
