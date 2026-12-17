import { readFile } from "node:fs/promises";
import path from "node:path";
import { PHOTO_MIME, PHOTO_NAME, uploadDir } from "@/lib/uploads";

export const dynamic = "force-dynamic";

// Melayani foto unggahan. Nama dibatasi pola ketat (tanpa path traversal).
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!PHOTO_NAME.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(uploadDir(), name));
    return new Response(new Uint8Array(buf), { headers: { "content-type": PHOTO_MIME[name.split(".")[1]], "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
