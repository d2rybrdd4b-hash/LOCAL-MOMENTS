import { eq } from "drizzle-orm";
import { db } from "@/db";
import { hostDocuments } from "@/db/schema";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { readStored } from "@/lib/storage";
import { audit } from "@/lib/audit";

/** Private Nachweise – nur für Administration/Moderation, jeder Abruf wird protokolliert. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!isStaff(user)) return new Response("Forbidden", { status: 403 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [doc] = await db.select().from(hostDocuments).where(eq(hostDocuments.id, id));
  if (!doc) return new Response("Not found", { status: 404 });
  const data = await readStored("private", doc.storageKey);
  if (!data) return new Response("Datei nicht gefunden", { status: 404 });
  await audit(user!.id, "document.view", "host_document", id, { hostId: doc.hostId });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `inline; filename="nachweis-${doc.id.slice(0, 8)}.${doc.mimeType === "application/pdf" ? "pdf" : "jpg"}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
