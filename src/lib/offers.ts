import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { offers, regions, type Offer, type User } from "@/db/schema";
import { isStaff } from "./auth";

export const MAX_IMAGES = 6;

/** Lädt ein Angebot nur, wenn der Benutzer Eigentümer (oder Admin/Moderator) ist. */
export async function loadOwnOffer(user: User, id: string): Promise<Offer | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [o] = await db.select().from(offers).where(eq(offers.id, id));
  if (!o) return null;
  if (o.ownerUserId !== user.id && !isStaff(user)) return null;
  return o;
}

/** Prüft, ob ein Angebot vollständig ist. Liefert eine Liste fehlender Punkte. */
export function offerChecklist(o: Offer): { label: string; ok: boolean; step: number }[] {
  const items = [
    { label: "Titel, Kategorie und Beschreibung", ok: o.title.length >= 5 && o.description.length >= 100, step: 1 },
    { label: "Öffentlicher Treffpunkt", ok: o.meetingPoint.length >= 5, step: 2 },
  ];
  if (o.type === "experience") {
    items.push({ label: "Preis, Zahlungs- und Stornobedingungen", ok: o.priceCents >= 100 && !!o.paymentTerms && !!o.cancellationPolicy, step: 3 });
    items.push({ label: "Mindestens ein eigenes Foto", ok: o.images.length > 0, step: 4 });
  }
  return items;
}

export async function regionTimezone(regionId: string) {
  const [r] = await db.select().from(regions).where(eq(regions.id, regionId));
  return r?.timezone ?? "Europe/Berlin";
}
