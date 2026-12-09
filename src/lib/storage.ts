import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { randomToken } from "./crypto";

/**
 * Datei-Speicher (lokales Dateisystem).
 *
 * - "public":  Angebots- und Profilbilder, ausgeliefert über /media/…
 * - "private": Nachweise von Gastgebern – NIE öffentlich; nur über /api/dokumente/[id]
 *              mit Admin-Prüfung abrufbar.
 *
 * Für Hosting ohne dauerhaften Datenträger (z. B. Vercel) muss diese Datei durch einen
 * S3-kompatiblen Speicher ersetzt werden (siehe docs/SETUP.md). Die Schnittstelle bleibt gleich.
 */
// Pfad kommt zur Laufzeit aus STORAGE_DIR – nicht vom Bundler verfolgen lassen.
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? "./storage");
type Area = "public" | "private";

export const IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const DOC_MAX_BYTES = 10 * 1024 * 1024;

function resolveKey(area: Area, key: string) {
  if (!/^[a-z0-9/_.-]+$/i.test(key) || key.includes("..")) throw new Error("invalid key");
  const full = path.join(/*turbopackIgnore: true*/ ROOT, area, key);
  if (!full.startsWith(path.join(ROOT, area) + path.sep)) throw new Error("invalid key");
  return full;
}

async function put(area: Area, key: string, data: Buffer) {
  const full = resolveKey(area, key);
  await mkdir(/*turbopackIgnore: true*/ path.dirname(full), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ full, data);
}

export async function readStored(area: Area, key: string): Promise<Buffer | null> {
  try {
    return await readFile(/*turbopackIgnore: true*/ resolveKey(area, key));
  } catch {
    return null;
  }
}

export async function removeStored(area: Area, key: string) {
  try {
    await unlink(/*turbopackIgnore: true*/ resolveKey(area, key));
  } catch {
    /* bereits entfernt */
  }
}

export class UploadError extends Error {}

/**
 * Öffentliches Bild: wird immer neu kodiert (entfernt EXIF/GPS-Daten und eingebettete Inhalte),
 * auf max. 2000 px begrenzt und als WebP gespeichert. Gibt den öffentlichen Pfad zurück.
 */
export async function savePublicImage(file: File, folder: string, maxSize = 2000): Promise<string> {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Keine Datei ausgewählt.");
  if (file.size > IMAGE_MAX_BYTES) throw new UploadError("Bild ist größer als 8 MB.");
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new UploadError("Nur JPG, PNG oder WebP erlaubt.");
  let out: Buffer;
  try {
    out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 })
      .rotate()
      .resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new UploadError("Die Datei konnte nicht als Bild gelesen werden.");
  }
  const key = `${folder}/${randomToken(12)}.webp`;
  await put("public", key, out);
  return `/media/${key}`;
}

export function publicKeyFromPath(p: string): string | null {
  return p.startsWith("/media/") ? p.slice(7) : null;
}

/**
 * Nachweis-Dokument (privat). Bilder werden neu kodiert, PDFs per Signatur geprüft.
 */
export async function savePrivateDocument(file: File, folder: string): Promise<{ key: string; mime: string; size: number }> {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Keine Datei ausgewählt.");
  if (file.size > DOC_MAX_BYTES) throw new UploadError("Datei ist größer als 10 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  if (file.type === "application/pdf" || buf.subarray(0, 5).toString() === "%PDF-") {
    if (buf.subarray(0, 5).toString() !== "%PDF-") throw new UploadError("Die Datei ist kein gültiges PDF.");
    const key = `${folder}/${randomToken(16)}.pdf`;
    await put("private", key, buf);
    return { key, mime: "application/pdf", size: buf.length };
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new UploadError("Erlaubt sind PDF, JPG, PNG oder WebP.");
  let out: Buffer;
  try {
    out = await sharp(buf, { limitInputPixels: 60_000_000 }).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
  } catch {
    throw new UploadError("Die Datei konnte nicht gelesen werden.");
  }
  const key = `${folder}/${randomToken(16)}.jpg`;
  await put("private", key, out);
  return { key, mime: "image/jpeg", size: out.length };
}
