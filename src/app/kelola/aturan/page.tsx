import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { getLoanRules, getHolidays, getConfig } from "@/lib/hub";
import { isAdmin } from "@/lib/auth-site";
import { PolicyForm } from "@/components/PolicyForm";
import { WaForm } from "@/components/WaForm";
import { getT } from "@/lib/i18n";
import { saveLoanRuleAction, deleteLoanRuleAction, saveHolidayAction, deleteHolidayAction } from "../actions";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const tglSingkat = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default async function AturanPage() {
  if (!(await can("sirkulasi"))) return <NoAccess module="sirkulasi" />;
  const t = await getT();
  const [{ rules, memberTypes, collectionTypes }, { holidays }, cfg, admin] = await Promise.all([getLoanRules(), getHolidays(), getConfig(), isAdmin()]);
  const mtName = (id: string | null) => (id ? memberTypes.find((m) => m.id === id)?.name ?? "?" : t("Semua tipe"));
  const ctName = (id: string | null) => (id ? collectionTypes.find((c) => c.id === id)?.name ?? "?" : t("Semua koleksi"));

  return (
    <div className="space-y-5">
      <div>
        <Link href="/kelola/sirkulasi" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Kembali ke sirkulasi")}</Link>
        <h1 className="mt-1 text-xl font-bold">{t("Aturan pinjam ⚖️")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {t("Override kebijakan default tipe anggota untuk kombinasi tipe-anggota × tipe-koleksi tertentu. Kosongkan salah satu = berlaku untuk semua.")}
        </p>
      </div>

      {admin && cfg.policy && (
        <div className="card">
          <h2 className="mb-3 font-semibold">{t("Kebijakan perpus: hold, blokir otomatis, buku hilang, field anggota")}</h2>
          <PolicyForm policy={cfg.policy} />
        </div>
      )}
      {admin && cfg.policy && (
        <div className="card">
          <h2 className="mb-3 font-semibold">{t("WhatsApp otomatis (gateway milik perpus)")}</h2>
          <WaForm wa={cfg.policy.wa ?? { configured: false, provider: "fonnte", url: "" }} />
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead><tr className="text-left" style={{ background: "var(--line)" }}>
            <th className="px-3 py-2">{t("Tipe anggota")}</th><th className="px-3 py-2">{t("Tipe koleksi")}</th>
            <th className="px-3 py-2">{t("Maks")}</th><th className="px-3 py-2">{t("Hari")}</th><th className="px-3 py-2">{t("Perpanjang")}</th>
            <th className="px-3 py-2">{t("Denda/hari")}</th><th className="px-3 py-2">{t("Toleransi")}</th><th className="px-3 py-2"></th>
          </tr></thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                <td className="px-3 py-2">{mtName(r.membershipTypeId)}</td>
                <td className="px-3 py-2">{ctName(r.collectionTypeId)}</td>
                <td className="px-3 py-2">{r.maxLoans}</td><td className="px-3 py-2">{r.loanDays}</td><td className="px-3 py-2">{r.maxRenewals}</td>
                <td className="px-3 py-2">Rp{r.finePerDay.toLocaleString("id-ID")}</td><td className="px-3 py-2">{r.graceDays}</td>
                <td className="px-3 py-2 text-right">
                  <form action={deleteLoanRuleAction}><input type="hidden" name="id" value={r.id} /><button className="text-xs text-red-600" type="submit">{t("Hapus")}</button></form>
                </td>
              </tr>
            ))}
            {rules.length === 0 && <tr><td colSpan={8} className="px-3 py-3 text-center text-xs" style={{ color: "var(--muted)" }}>{t("Belum ada override — memakai default tipe anggota.")}</td></tr>}
          </tbody>
        </table>
      </div>

      <form action={saveLoanRuleAction} className="card grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2"><label className="label">{t("Tipe anggota")}</label>
          <select name="membershipTypeId" className="input" defaultValue=""><option value="">{t("Semua tipe")}</option>{memberTypes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label">{t("Tipe koleksi")}</label>
          <select name="collectionTypeId" className="input" defaultValue=""><option value="">{t("Semua koleksi")}</option>{collectionTypes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label">{t("Maks pinjam")}</label><input name="maxLoans" type="number" min={0} defaultValue={2} className="input" /></div>
        <div><label className="label">{t("Lama (hari)")}</label><input name="loanDays" type="number" min={0} defaultValue={7} className="input" /></div>
        <div><label className="label">{t("Maks perpanjang")}</label><input name="maxRenewals" type="number" min={0} defaultValue={1} className="input" /></div>
        <div><label className="label">{t("Denda/hari")}</label><input name="finePerDay" type="number" min={0} defaultValue={0} className="input" /></div>
        <div><label className="label">{t("Toleransi (hari)")}</label><input name="graceDays" type="number" min={0} defaultValue={0} className="input" /></div>
        <div className="flex items-end sm:col-span-4"><button className="btn-primary" type="submit">{t("+ Tambah aturan")}</button></div>
      </form>

      {/* Hari libur */}
      <div>
        <h2 className="mb-1 font-semibold">{t("Hari libur 📅")}</h2>
        <p className="mb-3 text-sm" style={{ color: "var(--muted)" }}>{t("Tidak dihitung sebagai keterlambatan saat menghitung denda.")}</p>
        <div className="flex flex-wrap gap-2">
          {holidays.map((h) => (
            <span key={h.id} className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>
              {h.weekday != null ? t("Setiap {day}", { day: t(HARI[h.weekday]) }) : h.date ? tglSingkat(h.date) : ""}{h.description ? ` · ${h.description}` : ""}
              <form action={deleteHolidayAction} className="inline"><input type="hidden" name="id" value={h.id} /><button className="ml-1 hover:opacity-70" type="submit" aria-label={t("Hapus")}>✕</button></form>
            </span>
          ))}
          {holidays.length === 0 && <span className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada.")}</span>}
        </div>
        <form action={saveHolidayAction} className="card mt-3 grid gap-3 sm:grid-cols-3">
          <div><label className="label">{t("Tanggal spesifik")}</label><input name="date" type="date" className="input" /></div>
          <div><label className="label">{t("atau hari mingguan")}</label>
            <select name="weekday" className="input" defaultValue=""><option value="">—</option>{HARI.map((h, i) => <option key={i} value={i}>{t(h)}</option>)}</select>
          </div>
          <div><label className="label">{t("Keterangan")}</label><input name="description" placeholder={t("mis. HUT RI")} className="input" /></div>
          <div className="sm:col-span-3"><button className="btn-secondary" type="submit">{t("+ Tambah libur")}</button></div>
        </form>
      </div>
    </div>
  );
}
