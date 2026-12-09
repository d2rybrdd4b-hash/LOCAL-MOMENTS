import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { readStored } from "./storage";

const fontDir = path.join(process.cwd(), "src/assets/fonts");
let fonts: { name: string; data: Buffer; weight: 500 | 700; style: "normal" }[] | null = null;
async function loadFonts() {
  fonts ??= [
    { name: "Serif", data: await readFile(path.join(fontDir, "DejaVuSerif-Bold.ttf")), weight: 700, style: "normal" },
    { name: "Sans", data: await readFile(path.join(fontDir, "Inter-Medium.otf")), weight: 500, style: "normal" },
    { name: "Sans", data: await readFile(path.join(fontDir, "Inter-Bold.otf")), weight: 700, style: "normal" },
  ];
  return fonts;
}

export const CARD_FORMATS = {
  og: { width: 1200, height: 630, label: "Link-Vorschau / WhatsApp" },
  feed: { width: 1080, height: 1350, label: "Instagram-Beitrag (4:5)" },
  story: { width: 1080, height: 1920, label: "Instagram-/WhatsApp-Story (9:16)" },
} as const;
export type CardFormat = keyof typeof CARD_FORMATS;

/** Lädt ein Bild (öffentlicher Ordner oder Upload) als JPEG-Data-URL für die Kartenerzeugung. */
async function imageDataUrl(p: string | undefined, w: number, h: number): Promise<string | null> {
  if (!p || p.startsWith("illustration:")) return null;
  let buf: Buffer | null = null;
  try {
    if (p.startsWith("/media/")) buf = await readStored("public", p.slice(7));
    else if (/^\/[a-z0-9/_.-]+$/i.test(p) && !p.includes("..")) buf = await readFile(path.join(process.cwd(), "public", p));
  } catch {
    buf = null;
  }
  if (!buf) return null;
  const jpg = await sharp(buf).resize(w, h, { fit: "cover" }).jpeg({ quality: 80 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

export type CardData = {
  title: string;
  kicker: string; // z. B. "Kostenloses Treffen" oder Kategorie
  when: string | null; // "Sa., 14. Juni · 9:00 Uhr"
  where: string;
  price: string; // "kostenlos" | "49 € p. P. · Bezahlung vor Ort"
  image?: string;
  url: string; // Anzeige-URL ohne Protokoll
  demo: boolean;
};

export async function renderCard(format: CardFormat, d: CardData) {
  const { width, height } = CARD_FORMATS[format];
  const vertical = format !== "og";
  const imgH = vertical ? Math.round(height * 0.55) : height;
  const imgW = vertical ? width : Math.round(width * 0.46);
  const img = await imageDataUrl(d.image, imgW, imgH);
  const s = format === "story" ? 1.15 : format === "feed" ? 1 : 0.8;
  // Schriftgröße so wählen, dass auch lange Wörter ("Sonnenaufgangswanderung") in eine Zeile passen
  const availW = (vertical ? width : width - imgW) - 128 * s;
  const longest = Math.max(...d.title.split(/\s+/).map((w) => w.length));
  const titleSize = Math.min((d.title.length > 40 ? 58 : 70) * s, availW / (longest * 0.74));
  const panel = (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 64 * s, justifyContent: "space-between", background: "#F7F5EF" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontFamily: "Sans", fontWeight: 700, fontSize: 26 * s, color: "#59734D", letterSpacing: 3, textTransform: "uppercase" }}>{d.kicker}</div>
        <div style={{ display: "flex", fontFamily: "Serif", fontSize: titleSize, lineHeight: 1.1, color: "#222A25", marginTop: 18 * s }}>{d.title}</div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 28 * s, fontFamily: "Sans", fontWeight: 500, fontSize: 32 * s, color: "#222A25", gap: 10 * s }}>
          {d.when && <div style={{ display: "flex" }}>{d.when}</div>}
          <div style={{ display: "flex" }}>{d.where}</div>
          <div style={{ display: "flex", color: "#24473A", fontWeight: 700 }}>{d.price}</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 * s, fontFamily: "Sans", fontSize: 24 * s, color: "#24473A" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <svg width={54 * s} height={26 * s} viewBox="0 0 64 28">
            <path d="M2 26 L20 6 L28 15 L36 4 L62 26" stroke="#24473A" strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          <div style={{ display: "flex", fontFamily: "Serif", fontSize: 30 * s }}>Allgäu Offline Club</div>
        </div>
        <div style={{ display: "flex", fontWeight: 700 }}>{d.url}</div>
      </div>
    </div>
  );
  const picture = (
    <div style={{ display: "flex", position: "relative", width: imgW, height: imgH, background: "#DFE7DA" }}>
{/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse (Satori) braucht <img> */}
      {img ? <img src={img} width={imgW} height={imgH} style={{ objectFit: "cover" }} alt="" /> : null}
      {d.demo && (
        <div style={{ position: "absolute", top: 24, left: 24, display: "flex", background: "rgba(34,42,37,.75)", color: "white", fontFamily: "Sans", fontWeight: 700, fontSize: 22, padding: "6px 12px", borderRadius: 8 }}>
          DEMO
        </div>
      )}
    </div>
  );
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: vertical ? "column" : "row", width, height, background: "#F7F5EF" }}>
      {picture}
      {panel}
    </div>,
    { width, height, fonts: await loadFonts(), headers: { "Cache-Control": "public, max-age=600" } },
  );
}
