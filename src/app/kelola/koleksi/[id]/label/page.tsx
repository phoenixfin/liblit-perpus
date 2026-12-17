import Link from "next/link";
import { notFound } from "next/navigation";
import { getBiblioDetail, getConfig } from "@/lib/hub";
import { code39Svg } from "@/lib/barcode-svg";
import { PrintButton } from "@/components/PrintButton";
import { getT } from "@/lib/i18n";

export default async function LabelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getT();
  let detail;
  try { detail = await getBiblioDetail(id); } catch { notFound(); }
  const cfg = await getConfig();
  const libName = cfg.theme.name || cfg.library.name;

  return (
    <div className="px-4 py-6">
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } }`}</style>
      <div className="mb-4 flex items-center justify-between no-print">
        <Link href={`/kelola/koleksi/${id}`} className="text-sm" style={{ color: "var(--muted)" }}>{t("← Kembali")}</Link>
        <PrintButton label={t("Cetak label 🖨️")} />
      </div>

      <div className="print-area flex flex-wrap gap-2">
        {detail.items.map((it) => (
          <div key={it.id} className="rounded border p-2 text-center" style={{ borderColor: "#ccc", width: 200 }}>
            <p className="truncate text-[9px] font-semibold">{libName}</p>
            <p className="truncate text-[8px]" style={{ color: "#666" }}>{detail.biblio.title}</p>
            <div className="my-1 flex justify-center" dangerouslySetInnerHTML={{ __html: code39Svg(it.barcode, { height: 34 }) }} />
            <p className="font-mono text-[10px]">{it.barcode}</p>
            {it.callNumber && <p className="text-[10px] font-bold">{it.callNumber}</p>}
          </div>
        ))}
      </div>
      {detail.items.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada eksemplar.")}</p>}
    </div>
  );
}
