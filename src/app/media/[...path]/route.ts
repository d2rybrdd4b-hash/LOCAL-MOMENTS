import { readStored } from "@/lib/storage";

/** Liefert ausschließlich öffentliche Uploads (Bilder) aus. Private Nachweise liegen in einem anderen Bereich. */
export async function GET(_: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const key = path.join("/");
  if (!key.endsWith(".webp")) return new Response("Not found", { status: 404 });
  let data: Buffer | null = null;
  try {
    data = await readStored("public", key);
  } catch {
    data = null;
  }
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
