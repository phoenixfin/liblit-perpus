import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { getStocktake, getMasters } from "@/lib/hub";
import { initStocktakeAction } from "../actions";
import { Stocktake } from "@/components/Stocktake";
import { getT } from "@/lib/i18n";

const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function StocktakePage() {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const t = await getT();
  const [data, masters] = await Promise.all([getStocktake(), getMasters()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">{t("Stock-take (opname) 📦")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Cek fisik koleksi: scan tiap eksemplar; yang tak terscan saat selesai ditandai hilang.")}</p>
      </div>

      {data.active ? (
        <Stocktake initial={data} />
      ) : (
        <form action={initStocktakeAction} className="card grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3"><label className="label">{t("Nama sesi")}</label><input name="name" className="input" placeholder={t("mis. Opname Semester Genap")} /></div>
          <div><label className="label">{t("Batasi lokasi (opsional)")}</label>
            <select name="filterLocationId" className="input" defaultValue=""><option value="">{t("Semua lokasi")}</option>{masters.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
          <div><label className="label">{t("Batasi tipe koleksi (opsional)")}</label>
            <select name="filterCollTypeId" className="input" defaultValue=""><option value="">{t("Semua tipe")}</option>{masters.collectionTypes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="flex items-end"><button className="btn-primary" type="submit">{t("Mulai stock-take")}</button></div>
        </form>
      )}

      {data.history.length > 0 && (
        <div>
          <h2 className="mb-2 font-semibold">{t("Riwayat")}</h2>
          <ul className="space-y-1 text-sm">
            {data.history.map((h) => (
              <li key={h.id} className="flex justify-between rounded-lg border px-3 py-2" style={{ borderColor: "var(--line)" }}>
                <span>{h.name}</span><span style={{ color: "var(--muted)" }}>{t("selesai {date}", { date: tgl(h.finishedAt) })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
