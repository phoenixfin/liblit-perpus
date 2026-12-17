import Link from "next/link";
import { notFound } from "next/navigation";
import { getMember, getConfig } from "@/lib/hub";
import { code39Svg } from "@/lib/barcode-svg";
import { PrintButton } from "@/components/PrintButton";
import { getT } from "@/lib/i18n";

const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function KartuAnggotaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getT();
  let m;
  try { m = (await getMember(id)).member; } catch { notFound(); }
  const cfg = await getConfig();
  const libName = cfg.theme.name || cfg.library.name;
  const barcode = code39Svg(m.memberCode, { height: 40 });

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: absolute; left: 0; top: 0; } .no-print { display: none !important; } }`}</style>

      <div className="mb-4 flex items-center justify-between no-print">
        <Link href={`/kelola/anggota/${id}`} className="text-sm" style={{ color: "var(--muted)" }}>{t("← Kembali")}</Link>
        <PrintButton label={t("Cetak kartu 🖨️")} />
      </div>

      <div className="print-area">
        <div className="mx-auto w-[320px] overflow-hidden rounded-xl border" style={{ borderColor: "var(--line)" }}>
          <div className="px-4 py-2 text-white" style={{ background: "var(--primary)" }}>
            <p className="text-sm font-bold leading-tight">{libName}</p>
            <p className="text-[10px] opacity-90">{t("Kartu Anggota Perpustakaan")}</p>
          </div>
          <div className="p-4">
            <p className="text-lg font-bold leading-tight">{m.name}</p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{m.institution || " "}</p>
            <div className="mt-3 flex justify-center" dangerouslySetInnerHTML={{ __html: barcode }} />
            <p className="mt-1 text-center font-mono text-sm tracking-wider">{m.memberCode}</p>
            <p className="mt-2 text-center text-[10px]" style={{ color: "var(--muted)" }}>{t("Berlaku s/d {date}", { date: tgl(m.expireDate) })}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
