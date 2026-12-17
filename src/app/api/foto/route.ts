import { randomBytes } from "node:crypto";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { isAdmin } from "@/lib/auth-site";
import { MAX_PHOTO_BYTES, MAX_PHOTOS, sniffImage, uploadDir } from "@/lib/uploads";

export const dynamic = "force-dynamic";

// Unggah foto carousel (khusus Admin). Jenis dicek dari isi berkas, ukuran dibatasi.
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Khusus Admin." }, { status: 403 });
  let file: File | null = null;
  try { const f = (await req.formData()).get("file"); file = f instanceof File ? f : null; } catch { /* ditangani di bawah */ }
  if (!file) return Response.json({ error: "Pilih berkas foto." }, { status: 400 });
  if (file.size > MAX_PHOTO_BYTES) return Response.json({ error: "Foto terlalu besar (maks. 3 MB). Perkecil dulu." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniffImage(bytes);
  if (!ext) return Response.json({ error: "Hanya JPG, PNG, atau WebP." }, { status: 415 });
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  if ((await readdir(dir)).length >= MAX_PHOTOS) return Response.json({ error: `Penyimpanan foto penuh (${MAX_PHOTOS}). Hapus foto lama dulu.` }, { status: 409 });
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await writeFile(path.join(dir, name), bytes, { flag: "wx" });
  return Response.json({ url: `/foto/${name}` });
}
