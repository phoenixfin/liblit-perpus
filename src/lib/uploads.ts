import path from "node:path";
import os from "node:os";

// Foto unggahan admin (carousel). Disimpan di luar folder aplikasi agar tidak hilang saat deploy ulang:
// UPLOAD_DIR bila diatur, selain itu ~/perpus-uploads/<nama-situs>.
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const MAX_PHOTOS = 60;
export const PHOTO_NAME = /^[a-f0-9]{24}\.(jpg|png|webp)$/;
export const uploadDir = () =>
  process.env.UPLOAD_DIR || path.join(os.homedir(), "perpus-uploads", (process.env.APP_BASE_PATH || "root").replace(/[^\w-]/g, "") || "root");

export const PHOTO_MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Kenali jenis gambar dari byte awal (bukan dari nama/MIME kiriman klien). */
export function sniffImage(b: Uint8Array): "jpg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}
