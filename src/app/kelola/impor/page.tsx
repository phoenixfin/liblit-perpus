import { getMasters } from "@/lib/hub";
import { importMarcAction, importCsvAction } from "../actions";
import { MarcImportForm } from "@/components/MarcImportForm";
import { CsvImportForm } from "@/components/CsvImportForm";
import { getT } from "@/lib/i18n";

export default async function ImporPage() {
  const masters = await getMasters();
  const t = await getT();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold">{t("Impor & ekspor 📥")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {t("Migrasi katalog dari SLiMS/Libib/sumber lain. Judul identik otomatis digabung ke pool aliansi.")}
        </p>
      </div>

      <section>
        <h2 className="mb-2 font-semibold">{t("Impor MARC")}</h2>
        <MarcImportForm action={importMarcAction} masters={masters} />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">{t("Impor CSV")}</h2>
        <p className="mb-2 text-xs" style={{ color: "var(--muted)" }}>{t("Ekspor CSV dari Libib atau SLiMS bisa langsung diimpor (sesuaikan nama kolom).")}</p>
        <CsvImportForm action={importCsvAction} />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">{t("Ekspor CSV")}</h2>
        <p className="mb-2 text-sm" style={{ color: "var(--muted)" }}>{t("Unduh seluruh koleksi (satu baris per eksemplar) untuk cadangan atau migrasi.")}</p>
        <a href="../api/export-csv" className="btn-secondary inline-block">{t("⬇️ Unduh katalog CSV")}</a>
      </section>
    </div>
  );
}
