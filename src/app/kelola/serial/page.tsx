import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { getSerials, getLateIssues } from "@/lib/hub";
import { getT } from "@/lib/i18n";
import { addSerialAction, delSerialAction, addIssueAction, receiveIssueAction, delIssueAction, predictIssuesAction, claimIssueAction } from "../actions";

const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function SerialPage() {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const t = await getT();
  const [{ serials }, { late }] = await Promise.all([getSerials(), getLateIssues()]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">{t("Terbitan berkala 📰")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Kelola langganan majalah/surat kabar & catat nomor terbitan yang datang (kardex).")}</p>
      </div>

      <form action={addSerialAction} className="card grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2"><label className="label">{t("Judul langganan *")}</label><input name="title" required className="input" placeholder={t("mis. Majalah Tempo")} /></div>
        <div><label className="label">{t("Frekuensi")}</label><input name="period" className="input" placeholder={t("Mingguan")} /></div>
        <div><label className="label">{t("Mulai")}</label><input name="dateStart" type="date" className="input" /></div>
        <div><label className="label">{t("Jarak antar-terbitan (hari)")}</label><input name="frequencyDays" type="number" min={1} className="input" placeholder="7 / 14 / 30" /></div>
        <div><label className="label">{t("Toleransi telat (hari)")}</label><input name="graceDays" type="number" min={0} defaultValue={7} className="input" /></div>
        <div className="sm:col-span-4"><button className="btn-primary" type="submit">{t("+ Tambah langganan")}</button></div>
      </form>

      {late.length > 0 && (
        <div className="card" style={{ borderColor: "var(--danger)" }}>
          <h2 className="mb-2 font-semibold" style={{ color: "var(--danger)" }}>{t("Terbitan terlambat — perlu diklaim ({n})", { n: late.length })}</h2>
          <ul className="space-y-1 text-sm">
            {late.map((l) => (
              <li key={l.kardexId} className="flex items-center justify-between gap-2">
                <span><b>{l.title}</b> {l.seqNumber ?? ""} <span style={{ color: "var(--muted)" }}>{t("· telat {n} hari{claimed}", { n: l.lateDays, claimed: l.claimCount ? t(" · sudah diklaim {n}×", { n: l.claimCount }) : "" })}</span></span>
                <form action={claimIssueAction}><input type="hidden" name="kardexId" value={l.kardexId} /><button className="btn-secondary !px-2 !py-1 text-xs" type="submit">{t("Catat klaim")}</button></form>
              </li>
            ))}
          </ul>
        </div>
      )}

      {serials.map((s) => (
        <div key={s.id} className="card">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-bold">{s.title} {s.period && <span className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>{s.period}</span>}</p>
              <p className="text-xs" style={{ color: "var(--muted)" }}>{t("{r}/{e} nomor diterima · mulai {start}{freq}{late}", { r: s.received, e: s.expected, start: tgl(s.dateStart), freq: s.frequencyDays ? t(" · tiap {n} hari", { n: s.frequencyDays }) : "", late: s.lateCount ? t(" · {n} terlambat", { n: s.lateCount }) : "" })}</p>
            </div>
            <form action={delSerialAction}><input type="hidden" name="id" value={s.id} /><button className="text-xs text-red-600" type="submit">{t("Hapus")}</button></form>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {s.kardex.map((k) => (
                  <tr key={k.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                    <td className="py-1.5">{k.seqNumber || "—"}</td>
                    <td className="py-1.5 text-xs" style={{ color: "var(--muted)" }}>{t("diharap {date}", { date: tgl(k.expectedDate) })}</td>
                    <td className="py-1.5">
                      {k.late && <span className="chip mr-1" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{t("terlambat{claim}", { claim: k.claimCount ? t(" · klaim {n}×", { n: k.claimCount }) : "" })}</span>}
                      {k.receivedDate ? <span className="chip" style={{ background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" }}>{t("diterima {date}", { date: tgl(k.receivedDate) })}</span>
                        : <form action={receiveIssueAction} className="inline"><input type="hidden" name="kardexId" value={k.id} /><button className="btn-secondary !py-0.5 text-xs" type="submit">{t("Tandai diterima")}</button></form>}
                    </td>
                    <td className="py-1.5 text-right"><form action={delIssueAction} className="inline"><input type="hidden" name="kardexId" value={k.id} /><button className="text-xs text-red-500" type="submit">✕</button></form></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {s.frequencyDays && (
            <form action={predictIssuesAction} className="mt-3 flex items-end gap-2">
              <input type="hidden" name="serialId" value={s.id} />
              <div><label className="label">{t("Prediksi terbitan berikutnya")}</label><input name="count" type="number" min={1} max={24} defaultValue={6} className="input !w-24" /></div>
              <button className="btn-secondary" type="submit">{t("Buat jadwal")}</button>
            </form>
          )}
          <form action={addIssueAction} className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="serialId" value={s.id} />
            <div><label className="label">{t("Nomor terbitan")}</label><input name="seqNumber" className="input !w-40" placeholder="Vol 3 No 2" /></div>
            <div><label className="label">{t("Tgl diharapkan")}</label><input name="expectedDate" type="date" className="input !w-auto" /></div>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="received" /> {t("sudah diterima")}</label>
            <button className="btn-secondary" type="submit">{t("+ Nomor")}</button>
          </form>
        </div>
      ))}
      {serials.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada langganan.")}</p>}
    </div>
  );
}
