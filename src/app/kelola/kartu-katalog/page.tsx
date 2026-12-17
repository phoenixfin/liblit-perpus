import Link from "next/link";
import { listCatalog, getConfig } from "@/lib/hub";
import { PrintButton } from "@/components/PrintButton";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

// Kartu katalog gaya klasik (12,5 × 7,5 cm): tajuk pengarang, judul/pernyataan tanggung jawab,
// edisi, penerbitan, kolasi, seri, ISBN, subjek bernomor, nomor panggil di kiri atas.
export default async function KartuKatalogPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const t = await getT();
  const q = ((await searchParams).q ?? "").trim();
  const [cfg, cat] = await Promise.all([getConfig(), q ? listCatalog(q, 60, 0) : Promise.resolve({ total: 0, items: [] })]);
  const seen = new Set<string>();
  const titles = cat.items.filter((x) => (seen.has(x.biblio.id) ? false : (seen.add(x.biblio.id), true)));
  const libName = cfg.theme.name || cfg.library.name;
  return (
    <div>
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: absolute; left: 0; top: 0; } .no-print { display: none !important; } @page { size: A4; margin: 8mm; } .kk { break-inside: avoid; } }`}</style>
      <div className="no-print space-y-3">
        <Link href="/kelola/koleksi" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Koleksi")}</Link>
        <h1 className="text-xl font-bold">{t("Cetak kartu katalog 🗃️")}</h1>
        <form className="card flex flex-wrap items-end gap-3" method="get">
          <div className="min-w-48 flex-1"><label className="label">{t("Cari judul (judul / pengarang / ISBN)")}</label><input name="q" defaultValue={q} className="input" /></div>
          <button className="btn-secondary" type="submit">{t("Tampilkan")}</button>
          {titles.length > 0 && <PrintButton />}
        </form>
        {q && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("{n} judul. Satu kartu per judul (kartu utama).", { n: titles.length })}</p>}
      </div>
      <div className="print-area mt-4 grid gap-3" style={{ gridTemplateColumns: "repeat(2, 125mm)", justifyContent: "start" }}>
        {titles.map((x) => {
          const b = x.biblio;
          const call = b.callNumber || x.callNumber || "";
          const subs = (b.subjects ?? "").split(/[;|]/).map((s) => s.trim()).filter(Boolean);
          return (
            <div key={b.id} className="kk" style={{ width: "125mm", height: "75mm", border: "1px solid #444", padding: "5mm 6mm", fontFamily: "'Courier New', monospace", fontSize: "10.5pt", lineHeight: 1.35, color: "#111", background: "#fff", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: "6mm", top: "5mm", width: "26mm", fontWeight: 700 }}>
                {(call || "").split(/\s+/).map((c, i) => <div key={i}>{c}</div>)}
              </div>
              <div style={{ marginLeft: "28mm" }}>
                <div style={{ fontWeight: 700 }}>{(b.authors || "").split(/[;|]/)[0]?.trim()}</div>
                <div style={{ paddingLeft: "6mm" }}>
                  {b.title}{b.subtitle ? ` : ${b.subtitle}` : ""}{b.authors ? ` / ${b.authors.replace(/[;|]/g, ",")}` : ""}.
                  {b.edition ? ` — ${b.edition}.` : ""}
                  {" — "}{[b.pubPlace, b.publisher, b.publishYear].filter(Boolean).join(b.pubPlace && b.publisher ? " : " : ", ")}.
                </div>
                {b.collation && <div style={{ paddingLeft: "6mm" }}>{b.collation}{b.seriesTitle ? ` — (${b.seriesTitle})` : ""}</div>}
                {b.isbn && <div style={{ paddingLeft: "6mm" }}>ISBN {b.isbn}</div>}
                <div style={{ marginTop: "3mm", paddingLeft: "6mm" }}>
                  {subs.map((s, i) => <span key={i}>{i + 1}. {s}{"  "}</span>)}
                </div>
              </div>
              <div style={{ position: "absolute", bottom: "3mm", right: "6mm", fontSize: "7.5pt", color: "#555" }}>{libName}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
