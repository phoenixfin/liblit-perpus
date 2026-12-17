import Link from "next/link";
import { listCatalog, getConfig } from "@/lib/hub";
import { code39Svg } from "@/lib/barcode-svg";
import { PrintButton } from "@/components/PrintButton";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

// Template label = ukuran kertas stiker yang umum di Indonesia (A4, ukuran dalam mm).
// "barcode" = label barcode + judul; "spine" = label punggung (nomor panggil besar).
const PRESETS: Record<string, { name: string; cols: number; w: number; h: number; gap: number; kind: "barcode" | "spine" }> = {
  "63x34": { name: "Barcode 63×34 mm (3×8 / A4)", cols: 3, w: 63, h: 34, gap: 2, kind: "barcode" },
  "99x57": { name: "Barcode besar 99×57 mm (2×5 / A4)", cols: 2, w: 99, h: 57, gap: 2, kind: "barcode" },
  "38x21": { name: "Barcode kecil 38×21 mm (5×13 / A4)", cols: 5, w: 38, h: 21, gap: 1, kind: "barcode" },
  "spine-30x40": { name: "Punggung 30×40 mm (6 kolom / A4)", cols: 6, w: 30, h: 40, gap: 2, kind: "spine" },
  "spine-20x50": { name: "Punggung 20×50 mm (9 kolom / A4)", cols: 9, w: 20, h: 50, gap: 1, kind: "spine" },
};

export default async function LabelPage({ searchParams }: { searchParams: Promise<{ q?: string; preset?: string; skip?: string }> }) {
  const sp = await searchParams;
  const t = await getT();
  const presetKey = sp.preset && PRESETS[sp.preset] ? sp.preset : "63x34";
  const p = PRESETS[presetKey];
  const q = sp.q ?? "";
  const skip = Math.min(100, Math.max(0, parseInt(sp.skip ?? "0", 10) || 0)); // lewati N slot (lembar stiker terpakai sebagian)
  const [cfg, cat] = await Promise.all([getConfig(), q ? listCatalog(q, 200, 0) : Promise.resolve({ total: 0, items: [] })]);
  const libName = cfg.theme.name || cfg.library.name;

  return (
    <div>
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: absolute; left: 0; top: 0; } .no-print { display: none !important; } @page { size: A4; margin: 8mm; } }`}</style>
      <div className="no-print space-y-3">
        <Link href="/kelola/koleksi" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Koleksi")}</Link>
        <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-xl font-bold">{t("Cetak label 🏷️")}</h1><Link href="/kelola/kartu-katalog" className="btn-secondary text-sm">{t("Kartu katalog")}</Link></div>
        <form className="card flex flex-wrap items-end gap-3" method="get">
          <div className="min-w-48 flex-1"><label className="label">{t("Cari eksemplar (judul / barcode / ISBN)")}</label><input name="q" defaultValue={q} className="input" placeholder={t("mis. TBC-0001 atau kata judul")} /></div>
          <div><label className="label">{t("Template")}</label>
            <select name="preset" defaultValue={presetKey} className="input">{Object.entries(PRESETS).map(([k, v]) => <option key={k} value={k}>{t(v.name)}</option>)}</select></div>
          <div><label className="label">{t("Lewati slot")}</label><input name="skip" type="number" min={0} max={100} defaultValue={skip} className="input w-24" title={t("Bila lembar stiker sudah terpakai sebagian")} /></div>
          <button className="btn-secondary" type="submit">{t("Tampilkan")}</button>
          {cat.items.length > 0 && <PrintButton label={t("Cetak {n} label 🖨️", { n: cat.items.length })} />}
        </form>
        {q && <p className="text-xs" style={{ color: "var(--muted)" }}>{t("{n} dari {total} eksemplar (maks 200 per cetak). Gunakan skala 100% / “Actual size” saat mencetak.", { n: cat.items.length, total: cat.total })}</p>}
      </div>

      <div
        className="print-area mt-4"
        style={{ display: "grid", gridTemplateColumns: `repeat(${p.cols}, ${p.w}mm)`, gap: `${p.gap}mm`, width: "max-content" }}
      >
        {Array.from({ length: q ? skip : 0 }).map((_, i) => <div key={`s${i}`} style={{ width: `${p.w}mm`, height: `${p.h}mm` }} />)}
        {cat.items.map((it) => (
          <div key={it.id} style={{ width: `${p.w}mm`, height: `${p.h}mm`, border: "0.2mm solid #bbb", overflow: "hidden", padding: "1mm", textAlign: "center", boxSizing: "border-box", background: "#fff", color: "#000" }}>
            {p.kind === "barcode" ? (
              <>
                <p style={{ fontSize: "6pt", fontWeight: 700, lineHeight: 1.1 }} className="truncate">{libName}</p>
                <p style={{ fontSize: "5.5pt", color: "#555", lineHeight: 1.1 }} className="truncate">{it.biblio.title}</p>
                <div style={{ display: "flex", justifyContent: "center", margin: "0.5mm 0" }} dangerouslySetInnerHTML={{ __html: code39Svg(it.barcode, { height: Math.max(14, Math.round(p.h * 0.9)) }) }} />
                <p style={{ fontSize: "6.5pt", fontFamily: "monospace" }}>{it.barcode}</p>
              </>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", height: "100%", gap: "0.5mm" }}>
                <p style={{ fontSize: "5pt", color: "#555" }} className="truncate">{libName}</p>
                {(it.callNumber || it.biblio.callNumber || "—").split(/\s+/).filter(Boolean).slice(0, 4).map((part, i) => (
                  <p key={i} style={{ fontSize: i === 0 ? "10pt" : "9pt", fontWeight: 700, lineHeight: 1.05 }} className="break-all">{part}</p>
                ))}
                <p style={{ fontSize: "5pt", fontFamily: "monospace", marginTop: "auto" }}>{it.barcode}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
