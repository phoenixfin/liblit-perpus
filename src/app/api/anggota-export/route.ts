import { can } from "@/lib/auth-site";
import { getMemberExport } from "@/lib/hub";

// Unduhan data pribadi satu anggota (UU PDP) — hanya staf dengan akses modul "anggota".
export async function GET(req: Request) {
  if (!(await can("anggota"))) return new Response("Terkunci", { status: 401 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return new Response("id tidak valid", { status: 400 });
  try {
    const body = await getMemberExport(id);
    return new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="data-anggota-${id.slice(-6)}.json"` } });
  } catch {
    return new Response("Tidak ditemukan", { status: 404 });
  }
}
