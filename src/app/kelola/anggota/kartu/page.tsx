import Link from "next/link";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { listMembers, getConfig } from "@/lib/hub";
import { code39Svg } from "@/lib/barcode-svg";
import { PrintButton } from "@/components/PrintButton";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—");

// Cetak kartu anggota massal (padanan "member card printing" SLiMS): hasil pencarian → lembar A4 berisi banyak kartu.
export default async function KartuMassalPage({ searchParams }: { searchParams: Promise<{ q?: string; tema?: string }> }) {
  if (!(await can("anggota"))) return <NoAccess module="anggota" />;
  const sp = await searchParams;
  const t = await getT();
  const q = typeof sp.q === "string" ? sp.q : "";
  const tema = ["polos", "garis", "penuh"].includes(sp.tema ?? "") ? sp.tema! : "penuh";
  const [{ members, total }, cfg] = await Promise.all([listMembers(q, 100, 0), getConfig()]);
  const libName = cfg.theme.name || cfg.library.name;
  const head = tema === "penuh" ? { background: "var(--primary)", color: "#fff" } : tema === "garis" ? { borderBottom: "3px solid var(--primary)" } : { borderBottom: "1px solid var(--line)" };

  return (
    <div className="space-y-4">
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } @page { size: A4; margin: 8mm; } .kartu { break-inside: avoid; } }`}</style>
      <div className="no-print space-y-3">
        <Link href="/kelola/anggota" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Kembali")}</Link>
        <h1 className="text-xl font-bold">{t("Cetak kartu anggota massal 🪪")}</h1>
        <form className="card flex flex-wrap items-end gap-3" method="get">
          <div className="min-w-48 flex-1"><label className="label">{t("Filter (nama / nomor / institusi)")}</label><input name="q" defaultValue={q} className="input" /></div>
          <div><label className="label">{t("Gaya kartu")}</label>
            <select name="tema" defaultValue={tema} className="input"><option value="penuh">{t("Kepala berwarna")}</option><option value="garis">{t("Garis warna")}</option><option value="polos">{t("Polos (hemat tinta)")}</option></select></div>
          <button className="btn-secondary" type="submit">{t("Tampilkan")}</button>
          <PrintButton label={t("Cetak 🖨️")} />
        </form>
        <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Menampilkan {n} dari {total} anggota (maks. 100 per cetak). Persempit dengan filter.", { n: members.length, total })}</p>
      </div>
      <div className="print-area grid grid-cols-1 gap-3 sm:grid-cols-2" style={{ justifyItems: "center" }}>
        {members.filter((m) => !m.isPending).map((m) => (
          <div key={m.id} className="kartu w-[320px] overflow-hidden rounded-xl border bg-white" style={{ borderColor: "var(--line)" }}>
            <div className="px-4 py-2" style={head}>
              <p className="text-sm font-bold leading-tight">{libName}</p>
              <p className="text-[10px] opacity-90">{t("Kartu Anggota Perpustakaan")}</p>
            </div>
            <div className="p-4">
              <p className="text-lg font-bold leading-tight">{m.name}</p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>{m.institution || " "}</p>
              <div className="mt-3 flex justify-center" dangerouslySetInnerHTML={{ __html: code39Svg(m.memberCode, { height: 40 }) }} />
              <p className="mt-1 text-center font-mono text-sm tracking-wider">{m.memberCode}</p>
              {"expireDate" in m && <p className="mt-2 text-center text-[10px]" style={{ color: "var(--muted)" }}>{t("Berlaku s/d {date}", { date: tgl((m as { expireDate?: string | null }).expireDate ?? null) })}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
