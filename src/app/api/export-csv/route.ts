import { can } from "@/lib/auth-site";
import { exportCsv } from "@/lib/hub";

// Unduhan CSV katalog — hanya untuk pengelola yang sudah membuka gerbang PIN.
export async function GET() {
  if (!(await can("koleksi"))) return new Response("Terkunci", { status: 401 });
  const csv = await exportCsv();
  return new Response(csv, {
    status: 200,
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="katalog.csv"` },
  });
}
