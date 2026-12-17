import { getStaff } from "@/lib/hub";
import { isAdmin } from "@/lib/auth-site";
import { getT, bundle } from "@/lib/i18n";
import { TotpPanel } from "@/components/TotpPanel";
import { saveStaffAction, delStaffAction, setStaffPermsAction } from "../actions";

const MODULES: [string, string][] = [["koleksi", "Koleksi & katalog"], ["sirkulasi", "Sirkulasi & hold"], ["anggota", "Anggota"], ["laporan", "Laporan"], ["akuisisi", "Akuisisi"], ["rak", "Rak kurasi"]];

export default async function StafPage() {
  if (!(await isAdmin())) {
    return <p className="text-sm" style={{ color: "var(--muted)" }}>{(await getT())("Halaman ini khusus Admin.")}</p>;
  }
  const { staff, owner } = await getStaff();
  const t = await getT();
  const tt = bundle(t, "totp");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">{t("Staf & peran 👤")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          <span dangerouslySetInnerHTML={{ __html: t("Beri tiap staf PIN sendiri. <b>Admin</b> bisa semua; <b>Pustakawan</b> hanya modul yang kamu centang (tanpa tema/katalogisasi/staf). PIN utama tetap berlaku sebagai admin cadangan.") }} />
        </p>
      </div>

      <div className="card !p-4 space-y-2">
        <p className="text-sm font-semibold">{t("staff.2fa")} · {t("staff.owner")}</p>
        <TotpPanel subject="owner" on={!!owner?.totpOn} t={tt} />
      </div>

      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead><tr className="text-left" style={{ background: "var(--line)" }}><th className="px-3 py-2">{t("Nama")}</th><th className="px-3 py-2">{t("Peran")}</th><th className="px-3 py-2">{t("Akses modul")}</th><th className="px-3 py-2">{t("staff.2fa")}</th><th className="px-3 py-2"></th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                <td className="px-3 py-2">{s.name}</td>
                <td className="px-3 py-2"><span className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>{s.role === "ADMIN" ? t("role.admin") : t("Pustakawan")}</span></td>
                <td className="px-3 py-2">
                  {s.role === "ADMIN" ? <span className="text-xs" style={{ color: "var(--muted)" }}>{t("semua")}</span> : (
                    <form action={setStaffPermsAction} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <input type="hidden" name="id" value={s.id} />
                      {MODULES.map(([k, l]) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name="perms" value={k} defaultChecked={!s.perms || s.perms.includes(k)} />{t(l)}</label>)}
                      <button className="btn-secondary !px-2 !py-0.5" type="submit">{t("Simpan")}</button>
                    </form>
                  )}
                </td>
                <td className="px-3 py-2"><TotpPanel subject={s.id} on={!!s.totpOn} t={tt} /></td>
                <td className="px-3 py-2 text-right"><form action={delStaffAction}><input type="hidden" name="id" value={s.id} /><button className="text-xs text-red-600" type="submit">{t("Hapus")}</button></form></td>
              </tr>
            ))}
            {staff.length === 0 && <tr><td colSpan={5} className="px-3 py-3 text-center text-xs" style={{ color: "var(--muted)" }}>{t("Belum ada staf tambahan. Kamu login pakai PIN utama (admin).")}</td></tr>}
          </tbody>
        </table>
      </div>

      <form action={saveStaffAction} className="card grid gap-3 sm:grid-cols-3">
        <div><label className="label">{t("Nama staf")}</label><input name="name" required className="input" /></div>
        <div><label className="label">{t("PIN (min 4 digit)")}</label><input name="pin" required minLength={4} className="input font-mono" /></div>
        <div><label className="label">{t("Peran")}</label><select name="role" className="input" defaultValue="PUSTAKAWAN"><option value="PUSTAKAWAN">{t("Pustakawan")}</option><option value="ADMIN">{t("role.admin")}</option></select></div>
        <fieldset className="sm:col-span-3">
          <legend className="label">{t("Akses modul (untuk Pustakawan; Admin selalu penuh)")}</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{MODULES.map(([k, l]) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name="perms" value={k} defaultChecked />{t(l)}</label>)}</div>
        </fieldset>
        <div className="sm:col-span-3"><button className="btn-primary" type="submit">{t("+ Tambah staf")}</button></div>
      </form>
    </div>
  );
}
