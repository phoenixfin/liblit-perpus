import Link from "next/link";
import { getFunds, getOrders, getInvoices, getMasters } from "@/lib/hub";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { StateForm } from "@/components/StateForm";
import { getT } from "@/lib/i18n";
import { saveFundAction, delFundAction, createOrderAction, addInvoiceAction, payInvoiceAction } from "../actions";

export const dynamic = "force-dynamic";

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—");
const STATUS: Record<string, string> = { DRAFT: "Draf", ORDERED: "Dipesan", PARTIAL: "Sebagian diterima", RECEIVED: "Diterima", CANCELLED: "Dibatalkan" };

export default async function AkuisisiPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  if (!(await can("akuisisi"))) return <NoAccess module="akuisisi" />;
  const sp = await searchParams;
  const t = await getT();
  const tab = sp.tab === "anggaran" || sp.tab === "faktur" ? sp.tab : "pesanan";
  const [{ orders }, { funds }, { invoices }, masters] = await Promise.all([getOrders(), getFunds(), getInvoices(), getMasters()]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Akuisisi 🛒")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Anggaran → pesanan ke pemasok → penerimaan (eksemplar dibuat otomatis) → faktur. Usulan anggota bisa jadi baris pesanan.")}</p>
      </div>
      <nav className="flex gap-1 text-sm font-medium">
        {([["pesanan", t("Pesanan")], ["anggaran", t("Anggaran")], ["faktur", t("Faktur")]] as const).map(([k, l]) => (
          <Link key={k} href={`/kelola/akuisisi?tab=${k}`} className="rounded-full border px-4 py-1.5" style={tab === k ? { background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" } : { borderColor: "var(--line)" }}>{l}</Link>
        ))}
      </nav>

      {tab === "pesanan" && (
        <>
          <form action={createOrderAction} className="card flex flex-wrap items-end gap-3">
            <div><label className="label">{t("Pemasok")}</label>
              <select name="supplierId" className="input" defaultValue=""><option value="">—</option>{masters.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            <div className="min-w-48 flex-1"><label className="label">{t("Catatan")}</label><input name="notes" className="input" /></div>
            <button className="btn-primary" type="submit">{t("+ Pesanan baru")}</button>
          </form>
          <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
            <table className="w-full text-sm">
              <thead><tr className="text-left" style={{ background: "var(--line)" }}><th className="px-3 py-2">{t("No.")}</th><th className="px-3 py-2">{t("Pemasok")}</th><th className="px-3 py-2">{t("Status")}</th><th className="px-3 py-2 text-right">{t("Diterima")}</th><th className="px-3 py-2 text-right">{t("Total")}</th><th className="px-3 py-2">{t("Tgl")}</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                    <td className="px-3 py-2"><Link href={`/kelola/akuisisi/${o.id}`} className="font-mono underline">{o.number}</Link></td>
                    <td className="px-3 py-2">{o.supplier ?? "—"}</td>
                    <td className="px-3 py-2">{t(STATUS[o.status] ?? o.status)}</td>
                    <td className="px-3 py-2 text-right">{o.received}/{o.qty}</td>
                    <td className="px-3 py-2 text-right">{rupiah(o.total)}</td>
                    <td className="px-3 py-2 text-xs">{tgl(o.orderedAt ?? o.createdAt)}</td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-center" style={{ color: "var(--muted)" }}>{t("Belum ada pesanan.")}</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "anggaran" && (
        <>
          <form action={saveFundAction} className="card flex flex-wrap items-end gap-3">
            <div className="min-w-48 flex-1"><label className="label">{t("Nama anggaran")}</label><input name="name" required className="input" placeholder={t("mis. Dana Hibah 2026")} /></div>
            <div><label className="label">{t("Tahun")}</label><input name="fiscalYear" type="number" defaultValue={new Date().getFullYear()} className="input w-28" /></div>
            <div><label className="label">{t("Jumlah (Rp)")}</label><input name="amount" type="number" min={0} className="input w-40" /></div>
            <button className="btn-primary" type="submit">{t("+ Anggaran")}</button>
          </form>
          <div className="space-y-2">
            {funds.map((f) => {
              const pct = f.amount ? Math.min(100, Math.round(((f.spent + f.committed) / f.amount) * 100)) : 0;
              return (
                <div key={f.id} className="card !p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{f.name} <span className="text-xs font-normal" style={{ color: "var(--muted)" }}>· {f.fiscalYear}</span></p>
                    <form action={delFundAction}><input type="hidden" name="id" value={f.id} /><button className="text-xs text-red-600" type="submit">{t("Hapus")}</button></form>
                  </div>
                  <div className="mt-2 h-2 rounded-full" style={{ background: "var(--line)" }}><div className="h-2 rounded-full" style={{ width: `${pct}%`, background: f.remaining < 0 ? "var(--danger)" : "var(--accent)" }} /></div>
                  <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t("Anggaran {amt} · terpakai {spent} · dipesan {committed} · ", { amt: rupiah(f.amount), spent: rupiah(f.spent), committed: rupiah(f.committed) })}<b style={{ color: f.remaining < 0 ? "var(--danger)" : undefined }}>{t("sisa {amt}", { amt: rupiah(f.remaining) })}</b></p>
                </div>
              );
            })}
            {funds.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada anggaran. Pesanan tanpa anggaran tetap boleh, tapi tidak dicek.")}</p>}
          </div>
        </>
      )}

      {tab === "faktur" && (
        <>
          <div className="card">
            <StateForm action={addInvoiceAction} submit={t("Catat faktur")}>
              <div className="grid gap-3 sm:grid-cols-3">
                <div><label className="label">{t("Nomor faktur *")}</label><input name="number" required className="input" /></div>
                <div><label className="label">{t("Tanggal")}</label><input name="invoiceDate" type="date" className="input" /></div>
                <div><label className="label">{t("Total (Rp)")}</label><input name="total" type="number" min={0} className="input" /></div>
                <div className="sm:col-span-3"><label className="label">{t("Untuk pesanan (opsional)")}</label>
                  <select name="orderId" className="input" defaultValue=""><option value="">—</option>{orders.map((o) => <option key={o.id} value={o.id}>{o.number}{o.supplier ? ` · ${o.supplier}` : ""}</option>)}</select></div>
              </div>
            </StateForm>
          </div>
          <ul className="space-y-1">
            {invoices.map((i) => (
              <li key={i.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                <span><b className="font-mono">{i.number}</b> · {rupiah(i.total)} · {tgl(i.invoiceDate)}</span>
                <form action={payInvoiceAction} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={i.id} />
                  {i.paidAt ? (<><span className="chip" style={{ background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" }}>{t("lunas {date}", { date: tgl(i.paidAt) })}</span><input type="hidden" name="paid" value="0" /><button className="text-xs" style={{ color: "var(--muted)" }} type="submit">{t("batalkan")}</button></>)
                    : <button className="btn-secondary !px-2 !py-1 text-xs" type="submit">{t("Tandai lunas")}</button>}
                </form>
              </li>
            ))}
            {invoices.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada faktur.")}</p>}
          </ul>
        </>
      )}
    </div>
  );
}
