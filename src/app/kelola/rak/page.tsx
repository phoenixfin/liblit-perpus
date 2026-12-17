import Link from "next/link";
import { getShelves } from "@/lib/hub";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { StateForm } from "@/components/StateForm";
import { saveShelfAction, delShelfAction } from "../actions";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function RakPage() {
  if (!(await can("rak"))) return <NoAccess module="rak" />;
  const { shelves } = await getShelves();
  const t = await getT();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Rak kurasi 📚")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Susun daftar bacaan tematik (“Bacaan Hujan-Hujan”, “Untuk Pemula”…). Rak publik tampil di katalog Literasi Bandung.")}</p>
      </div>
      <div className="card">
        <StateForm action={saveShelfAction} submit={t("+ Buat rak")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">{t("Judul rak *")}</label><input name="title" required className="input" /></div>
            <div><label className="label">{t("Deskripsi")}</label><input name="description" className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublic" defaultChecked /> {t("Tampilkan di katalog publik")}</label>
          </div>
        </StateForm>
      </div>
      <ul className="space-y-2">
        {shelves.map((s) => (
          <li key={s.id} className="flex items-center justify-between rounded-lg border px-4 py-3" style={{ borderColor: "var(--line)" }}>
            <Link href={`/kelola/rak/${s.id}`} className="min-w-0">
              <b>{s.title}</b> <span className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>{s.isPublic ? t("publik") : t("privat")}</span>
              <span className="block text-xs" style={{ color: "var(--muted)" }}>{t("{n} judul{desc}", { n: s.count, desc: s.description ? ` · ${s.description}` : "" })}</span>
            </Link>
            <form action={delShelfAction}><input type="hidden" name="id" value={s.id} /><button className="text-xs text-red-600" type="submit">{t("Hapus")}</button></form>
          </li>
        ))}
        {shelves.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada rak.")}</p>}
      </ul>
    </div>
  );
}
