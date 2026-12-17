import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { getReports, getReportGrid } from "@/lib/hub";
import { ReportChart } from "@/components/ReportChart";
import { getT, type TFn } from "@/lib/i18n";

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
const tgl = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "danger" | "success" }) {
  return (
    <div className="card !p-4">
      <p className="text-xs" style={{ color: "var(--muted)" }}>{label}</p>
      <p className="mt-1 text-2xl font-bold" style={tone === "danger" ? { color: "var(--danger)" } : tone === "success" ? { color: "var(--success)" } : undefined}>{value}</p>
    </div>
  );
}

function Bars({ title, rows, t }: { title: string; rows: { name: string; count: number }[]; t: TFn }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="card">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada data.")}</p> : (
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li key={i} className="text-sm">
              <div className="flex justify-between"><span>{r.name}</span><span className="font-medium">{r.count}</span></div>
              <div className="mt-0.5 h-1.5 rounded-full" style={{ background: "var(--line)" }}>
                <div className="h-1.5 rounded-full" style={{ width: `${(r.count / max) * 100}%`, background: "var(--accent)" }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function LaporanPage() {
  if (!(await can("laporan"))) return <NoAccess module="laporan" />;
  const [r, trend] = await Promise.all([getReports(), getReportGrid("monthly").catch(() => null)]);
  const t = await getT();
  const s = r.summary;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t("Laporan 📊")}</h1>
        <a href="/kelola/laporan/tabel" className="btn-secondary shrink-0">{t("Laporan tabel & CSV →")}</a>
      </div>

      {trend && (
        <div className="card">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-semibold">{t("Tren 12 bulan terakhir")}</h2>
            <a href="/kelola/laporan/tabel?type=monthly" className="text-xs font-semibold" style={{ color: "var(--primary)" }}>{t("Lihat tabel")} →</a>
          </div>
          <ReportChart grid={trend} empty={t("Belum ada data.")} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Stat label={t("Jumlah judul")} value={s.titles} />
        <Stat label={t("Eksemplar")} value={s.copies} />
        <Stat label={t("Tersedia")} value={s.available} tone="success" />
        <Stat label={t("Sedang dipinjam")} value={s.borrowed} />
        <Stat label={t("Anggota")} value={s.members} />
        <Stat label={t("Pinjaman aktif")} value={s.activeLoans} />
        <Stat label={t("Terlambat")} value={s.overdueCount} tone={s.overdueCount ? "danger" : undefined} />
        <Stat label={t("Denda tertunggak")} value={rupiah(s.totalFinesOutstanding)} tone={s.totalFinesOutstanding ? "danger" : undefined} />
        <Stat label={t("Pinjam bulan ini")} value={s.loansThisMonth} />
        <Stat label={t("Kembali bulan ini")} value={s.returnsThisMonth} />
        <Stat label={t("Pengunjung hari ini")} value={s.visitorsToday} />
        <Stat label={t("Total kunjungan")} value={s.visitorsTotal} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Bars t={t} title={t("Koleksi per tipe")} rows={r.byCollection} />
        <Bars t={t} title={t("Anggota per tipe")} rows={r.byMemberType} />
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">{t("Judul terpopuler")}</h2>
        {r.mostLoaned.length === 0 ? <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada peminjaman.")}</p> : (
          <ol className="space-y-1 text-sm">
            {r.mostLoaned.map((m, i) => (
              <li key={i} className="flex justify-between"><span>{i + 1}. {m.title}</span><span className="font-medium">{m.count}×</span></li>
            ))}
          </ol>
        )}
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold" style={{ color: r.overdue.length ? "var(--danger)" : undefined }}>{t("Daftar terlambat ({n})", { n: r.overdue.length })}</h2>
        {r.overdue.length === 0 ? <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Tidak ada keterlambatan 🎉")}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left" style={{ color: "var(--muted)" }}><th className="py-1">{t("Anggota")}</th><th className="py-1">{t("Judul")}</th><th className="py-1">{t("Jatuh tempo")}</th><th className="py-1">{t("Telat")}</th></tr></thead>
              <tbody>
                {r.overdue.map((o, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: "var(--line)" }}>
                    <td className="py-1.5">{o.member} <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>{o.memberCode}</span></td>
                    <td className="py-1.5">{o.title}</td><td className="py-1.5">{tgl(o.dueDate)}</td>
                    <td className="py-1.5" style={{ color: "var(--danger)" }}>{t("{n} hari", { n: o.lateDays })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {r.outstandingFines.length > 0 && (
        <div className="card">
          <h2 className="mb-3 font-semibold">{t("Denda tertunggak")}</h2>
          <table className="w-full text-sm">
            <tbody>
              {r.outstandingFines.map((f, i) => (
                <tr key={i} className="border-t" style={{ borderColor: "var(--line)" }}>
                  <td className="py-1.5">{f.name} <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>{f.memberCode}</span></td>
                  <td className="py-1.5 text-right font-medium" style={{ color: "var(--danger)" }}>{rupiah(f.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
