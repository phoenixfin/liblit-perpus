import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { getReportGrid } from "@/lib/hub";
import { PrintButton } from "@/components/PrintButton";
import { getT } from "@/lib/i18n";
import { ReportChart } from "@/components/ReportChart";

const CHARTABLE = new Set(["popular", "member-activity", "classes", "visits-daily", "visits-room", "monthly"]);

export const dynamic = "force-dynamic";

const TYPES: [string, string][] = [
  ["loans", "Peminjaman"], ["overdue", "Keterlambatan"], ["fines", "Mutasi denda"], ["members", "Daftar anggota"],
  ["popular", "Judul terpopuler"], ["member-activity", "Anggota teraktif"], ["classes", "Per kelas DDC"],
  ["never-borrowed", "Belum pernah dipinjam"], ["lost", "Hilang / rusak"], ["visitors", "Kunjungan"], ["holds", "Reservasi"],
  ["due-soon", "Akan jatuh tempo (7 hari)"], ["procurement", "Pengadaan"], ["visits-daily", "Kunjungan per hari"], ["visits-room", "Kunjungan per ruang"], ["monthly", "Tren 12 bulan"],
];

export default async function TabelPage({ searchParams }: { searchParams: Promise<{ type?: string; from?: string; to?: string }> }) {
  if (!(await can("laporan"))) return <NoAccess module="laporan" />;
  const sp = await searchParams;
  const t = await getT();
  const type = TYPES.some(([k]) => k === sp.type) ? sp.type! : "loans";
  const grid = await getReportGrid(type, sp.from, sp.to);
  const qs = new URLSearchParams({ type, from: sp.from ?? "", to: sp.to ?? "" }).toString();

  return (
    <div className="space-y-4">
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } @page { size: A4 landscape; margin: 10mm; } }`}</style>
      <div className="no-print">
        <Link href="/kelola/laporan" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Ringkasan laporan")}</Link>
        <h1 className="mt-1 text-xl font-bold">{t("Laporan tabel 📑")}</h1>
      </div>

      <form className="card no-print flex flex-wrap items-end gap-3" method="get">
        <div><label className="label">{t("Jenis laporan")}</label>
          <select name="type" defaultValue={type} className="input">{TYPES.map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select></div>
        <div><label className="label">{t("Dari")}</label><input type="date" name="from" defaultValue={sp.from ?? ""} className="input" /></div>
        <div><label className="label">{t("Sampai")}</label><input type="date" name="to" defaultValue={sp.to ?? ""} className="input" /></div>
        <button className="btn-primary" type="submit">{t("Tampilkan")}</button>
        <a className="btn-secondary" href={`/api/laporan-csv?${qs}`}>CSV ⬇</a>
        <a className="btn-secondary" href={`/api/laporan-csv?${qs}&format=xls`}>Excel ⬇</a>
        <PrintButton label={t("PDF / Cetak 🖨️")} />
      </form>

      <div className="print-area space-y-2">
      <h2 className="font-semibold">{grid.title} <span className="text-sm font-normal" style={{ color: "var(--muted)" }}>{t("· {n} baris", { n: grid.rows.length })}</span></h2>
      {CHARTABLE.has(type) && grid.rows.length > 0 && <div className="card"><ReportChart grid={grid} empty={t("Tidak ada data pada rentang ini.")} /></div>}
      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead><tr className="text-left" style={{ background: "var(--line)" }}>{grid.columns.map((c) => <th key={c} className="whitespace-nowrap px-3 py-2">{c}</th>)}</tr></thead>
          <tbody>
            {grid.rows.length === 0 && <tr><td className="px-3 py-3" colSpan={grid.columns.length} style={{ color: "var(--muted)" }}>{t("Tidak ada data pada rentang ini.")}</td></tr>}
            {grid.rows.slice(0, 500).map((r, i) => (
              <tr key={i} className="border-t" style={{ borderColor: "var(--line)" }}>
                {r.map((v, j) => <td key={j} className="px-3 py-1.5">{String(v)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
      {grid.rows.length > 500 && <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Menampilkan 500 baris pertama — unduh CSV untuk semuanya.")}</p>}
    </div>
  );
}
