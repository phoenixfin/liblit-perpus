import { can } from "@/lib/auth-site";
import { getReportGridCsv } from "@/lib/hub";

// Unduhan CSV laporan tabel — hanya untuk pengelola yang sudah membuka gerbang PIN.
export async function GET(req: Request) {
  if (!(await can("laporan"))) return new Response("Terkunci", { status: 401 });
  const u = new URL(req.url);
  const type = u.searchParams.get("type") ?? "";
  if (!/^[a-z-]{2,24}$/.test(type)) return new Response("type tidak valid", { status: 400 });
  const xls = u.searchParams.get("format") === "xls";
  const body = await getReportGridCsv(type, u.searchParams.get("from") ?? "", u.searchParams.get("to") ?? "", xls ? "xls" : "csv");
  return new Response(body, {
    headers: { "content-type": xls ? "application/vnd.ms-excel; charset=utf-8" : "text/csv; charset=utf-8", "content-disposition": `attachment; filename="laporan-${type}.${xls ? "xls" : "csv"}"` },
  });
}
