import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { getOrphans } from "@/lib/hub";
import { StateForm } from "@/components/StateForm";
import { purgeOrphansAction } from "../actions";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function OtoritasPage() {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const t = await getT();
  const o = await getOrphans();
  const total = o.authors + o.topics + o.publishers + o.places;
  const rows: [string, number][] = [[t("Pengarang"), o.authors], [t("Subjek"), o.topics], [t("Penerbit"), o.publishers], [t("Tempat terbit"), o.places]];
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">{t("Pemeliharaan otoritas 🧹")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Nama pengarang, subjek, penerbit, dan tempat terbit yang tidak terhubung ke judul mana pun. Daftar otoritas dipakai bersama oleh semua perpustakaan di aliansi, jadi hanya entri yatim yang dibersihkan; tidak ada perpustakaan yang terdampak.")}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map(([k, n]) => (<div key={k} className="card text-center"><p className="text-2xl font-bold">{n}</p><p className="text-xs" style={{ color: "var(--muted)" }}>{k}</p></div>))}
      </div>
      {total > 0 ? (
        <div className="card"><StateForm action={purgeOrphansAction} submit={t("Bersihkan {n} entri yatim", { n: total })}><p className="text-sm">{t("Entri ini akan dihapus permanen. Judul dan eksemplar tidak tersentuh.")}</p></StateForm></div>
      ) : <p className="card text-center text-sm" style={{ color: "var(--muted)" }}>{t("Tidak ada entri yatim. Semua rapi ✨")}</p>}
    </div>
  );
}
