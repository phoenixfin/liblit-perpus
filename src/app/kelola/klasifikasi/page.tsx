import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { StateForm } from "@/components/StateForm";
import { getLocalClasses } from "@/lib/hub";
import { saveLocalClassAction, delLocalClassAction, autoClassAction } from "../actions";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function KlasifikasiPage() {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const t = await getT();
  const { classes } = await getLocalClasses();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Klasifikasi perpustakaan")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Susun kelas sendiri untuk koleksimu. Klasifikasi pusat (DDC) tetap berlaku untuk katalog bersama; padanan DDC di sini hanya dipakai untuk mengisi otomatis.")}</p>
      </div>

      <ul className="space-y-2">
        {classes.map((c) => (
          <li key={c.id} className="card flex flex-wrap items-end gap-2 !p-3">
            <div className="min-w-0 flex-1">
              <StateForm action={saveLocalClassAction} submit={t("Simpan")}>
                <input type="hidden" name="id" value={c.id} />
                <div className="grid gap-2 sm:grid-cols-[7rem_1fr_7rem]">
                  <input name="code" defaultValue={c.code} className="input" required aria-label={t("Kode")} />
                  <input name="name" defaultValue={c.name} className="input" required aria-label={t("Nama kelas")} />
                  <input name="ddc" defaultValue={c.ddc ?? ""} className="input" placeholder="DDC" aria-label={t("Padanan DDC")} />
                </div>
              </StateForm>
              <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t("{n} judul", { n: c.count })}</p>
            </div>
            <form action={delLocalClassAction}><input type="hidden" name="id" value={c.id} /><button className="btn-danger !px-3 !py-1.5 text-xs" type="submit">{t("Hapus")}</button></form>
          </li>
        ))}
        {classes.length === 0 && <li className="card text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada kelas lokal.")}</li>}
      </ul>

      <section className="card">
        <p className="mb-2 font-semibold">{t("Tambah kelas")}</p>
        <StateForm action={saveLocalClassAction} submit={t("Tambah")}>
          <div className="grid gap-2 sm:grid-cols-[7rem_1fr_7rem]">
            <input name="code" className="input" placeholder={t("Kode")} required />
            <input name="name" className="input" placeholder={t("Nama kelas")} required />
            <input name="ddc" className="input" placeholder={t("Padanan DDC")} />
          </div>
        </StateForm>
      </section>

      <section className="card space-y-2">
        <p className="font-semibold">{t("Isi otomatis dari DDC")}</p>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Judul yang belum punya kelas lokal dan DDC-nya cocok dengan padanan akan diberi kelas. Judul lain bisa diatur dari halaman bukunya, atau lewat kolom localclass pada impor CSV.")}</p>
        <StateForm action={autoClassAction} submit={t("Jalankan")}><span /></StateForm>
      </section>
    </div>
  );
}
