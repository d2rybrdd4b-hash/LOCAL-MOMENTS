import QRCode from "qrcode";
import { appUrl } from "@/config/brand";

/**
 * QR-Code für Seiten dieser Plattform. Es werden ausschließlich eigene Pfade akzeptiert –
 * so kann der Dienst nicht für fremde (z. B. Phishing-)Links missbraucht werden.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const p = u.searchParams.get("p") ?? "/";
  if (!p.startsWith("/") || p.startsWith("//") || p.length > 300 || /[\s<>"]/.test(p)) return new Response("Bad path", { status: 400 });
  const target = appUrl(p);
  const format = u.searchParams.get("format") === "png" ? "png" : "svg";
  const opts = { margin: 1, color: { dark: "#24473A", light: "#FFFFFF" }, errorCorrectionLevel: "M" as const };
  const headers = { "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" };
  if (format === "png") {
    const buf = await QRCode.toBuffer(target, { ...opts, width: 1024 });
    return new Response(new Uint8Array(buf), { headers: { ...headers, "Content-Type": "image/png", "Content-Disposition": `inline; filename="qr.png"` } });
  }
  const svg = await QRCode.toString(target, { ...opts, type: "svg" });
  return new Response(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
}
