import Link from "next/link";
import { isAdmin } from "@/lib/auth-site";
import { getAudit } from "@/lib/hub";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";
const PER = 50;

export default async function LogPage({ searchParams }: { searchParams: Promise<{ page?: string; action?: string }> }) {
  const t = await getT();
  if (!(await isAdmin())) return <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Halaman ini khusus Admin.")}</p>;
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const action = typeof sp.action === "string" ? sp.action : "";
  const { total, rows, actions } = await getAudit(PER, (page - 1) * PER, action);
  const pages = Math.max(1, Math.ceil(total / PER));
  const qs = (p: number) => `?${new URLSearchParams({ ...(action ? { action } : {}), page: String(p) })}`;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">{t("Log aktivitas 🧾")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Kejadian penting yang dicatat sistem (anggota, sirkulasi, koleksi). {n} catatan.", { n: total })}</p>
      </div>
      <form className="flex flex-wrap items-end gap-2" method="get">
        <div><label className="label">{t("Jenis kejadian")}</label>
          <select name="action" defaultValue={action} className="input"><option value="">{t("Semua")}</option>{actions.map((a) => <option key={a.action} value={a.action}>{a.action} ({a.count})</option>)}</select></div>
        <button className="btn-secondary" type="submit">{t("Tampilkan")}</button>
      </form>
      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead><tr className="text-left" style={{ background: "var(--line)" }}><th className="px-3 py-2">{t("Waktu")}</th><th className="px-3 py-2">{t("Kejadian")}</th><th className="px-3 py-2">{t("Objek")}</th><th className="px-3 py-2">{t("Keterangan")}</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-3" style={{ color: "var(--muted)" }}>{t("Belum ada catatan.")}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t align-top" style={{ borderColor: "var(--line)" }}>
                <td className="whitespace-nowrap px-3 py-1.5 font-mono text-xs">{new Date(r.at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="px-3 py-1.5 font-mono text-xs">{r.action}</td>
                <td className="px-3 py-1.5 text-xs">{r.entity}</td>
                <td className="px-3 py-1.5 text-xs" style={{ color: "var(--muted)" }}>{r.detail ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm">
          {page > 1 ? <Link href={qs(page - 1)} className="btn-secondary">←</Link> : <span className="btn-secondary opacity-40">←</span>}
          <span style={{ color: "var(--muted)" }}>{t("Hal {p}/{n}", { p: page, n: pages })}</span>
          {page < pages ? <Link href={qs(page + 1)} className="btn-secondary">→</Link> : <span className="btn-secondary opacity-40">→</span>}
        </nav>
      )}
    </div>
  );
}
