import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder, getFunds, getMasters, listRequests } from "@/lib/hub";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { StateForm } from "@/components/StateForm";
import { getT } from "@/lib/i18n";
import { addLineAction, lineFromRequestAction, delLineAction, placeOrderAction, cancelOrderAction, receiveLineAction, addInvoiceAction } from "../../actions";

export const dynamic = "force-dynamic";

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
const STATUS: Record<string, string> = { DRAFT: "Draf", ORDERED: "Dipesan", PARTIAL: "Sebagian diterima", RECEIVED: "Diterima", CANCELLED: "Dibatalkan" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await can("akuisisi"))) return <NoAccess module="akuisisi" />;
  const { id } = await params;
  const t = await getT();
  let d;
  try { d = await getOrder(id); } catch { notFound(); }
  const [{ funds }, masters, reqs] = await Promise.all([getFunds(), getMasters(), listRequests("PENDING")]);
  const { order, lines, invoices } = d;
  const draft = order.status === "DRAFT";
  const receiving = order.status === "ORDERED" || order.status === "PARTIAL";

  return (
    <div className="space-y-5">
      <div>
        <Link href="/kelola/akuisisi" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Akuisisi")}</Link>
        <h1 className="mt-1 text-xl font-bold"><span className="font-mono">{order.number}</span> <span className="chip text-xs" style={{ background: "var(--line)", color: "var(--muted)" }}>{t(STATUS[order.status] ?? order.status)}</span></h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{order.supplier ?? t("Tanpa pemasok")}{t(" · total {amt}", { amt: rupiah(d.total) })}{order.notes ? ` · ${order.notes}` : ""}</p>
      </div>

      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead><tr className="text-left" style={{ background: "var(--line)" }}><th className="px-3 py-2">{t("Judul")}</th><th className="px-3 py-2">{t("Anggaran")}</th><th className="px-3 py-2 text-right">{t("Jml")}</th><th className="px-3 py-2 text-right">{t("Harga")}</th><th className="px-3 py-2 text-right">{t("Diterima")}</th><th className="px-3 py-2"></th></tr></thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-t align-top" style={{ borderColor: "var(--line)" }}>
                <td className="px-3 py-2"><b>{l.title}</b><span className="block text-xs" style={{ color: "var(--muted)" }}>{[l.authors, l.publisher, l.isbn].filter(Boolean).join(" · ")}</span></td>
                <td className="px-3 py-2 text-xs">{l.fund ?? "—"}</td>
                <td className="px-3 py-2 text-right">{l.quantity}</td>
                <td className="px-3 py-2 text-right">{rupiah(l.unitPrice)}</td>
                <td className="px-3 py-2 text-right">{l.receivedQty}/{l.quantity}</td>
                <td className="px-3 py-2">
                  {draft && <form action={delLineAction}><input type="hidden" name="lineId" value={l.id} /><input type="hidden" name="orderId" value={order.id} /><button className="text-xs text-red-600" type="submit">{t("Hapus")}</button></form>}
                  {receiving && l.status === "OPEN" && (
                    <details>
                      <summary className="cursor-pointer text-xs underline">{t("Terima…")}</summary>
                      <div className="mt-2 w-64">
                        <StateForm action={receiveLineAction} submit={t("Terima & buat eksemplar")}>
                          <input type="hidden" name="lineId" value={l.id} /><input type="hidden" name="orderId" value={order.id} />
                          <div className="space-y-2">
                            <div><label className="label">{t("Jumlah (maks {n})", { n: l.quantity - l.receivedQty })}</label><input name="qty" type="number" min={1} max={l.quantity - l.receivedQty} defaultValue={l.quantity - l.receivedQty} className="input" /></div>
                            <select name="collectionTypeId" className="input" defaultValue={masters.collectionTypes.find((c) => c.isDefault)?.id ?? ""}><option value="">{t("Tipe koleksi…")}</option>{masters.collectionTypes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                            <select name="locationId" className="input" defaultValue=""><option value="">{t("Lokasi…")}</option>{masters.locations.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
                            <input name="invoiceNo" className="input" placeholder={t("No. faktur (opsional)")} />
                          </div>
                        </StateForm>
                      </div>
                    </details>
                  )}
                  {l.status === "RECEIVED" && <span className="text-xs" style={{ color: "var(--success)" }}>{t("✓ selesai")}</span>}
                </td>
              </tr>
            ))}
            {lines.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-center" style={{ color: "var(--muted)" }}>{t("Belum ada baris.")}</td></tr>}
          </tbody>
        </table>
      </div>

      {draft && (
        <>
          <div className="card">
            <p className="mb-2 text-sm font-semibold">{t("Tambah baris")}</p>
            <StateForm action={addLineAction} submit={t("+ Tambah baris")}>
              <input type="hidden" name="orderId" value={order.id} />
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2"><label className="label">{t("Judul *")}</label><input name="title" required className="input" /></div>
                <div><label className="label">{t("Pengarang")}</label><input name="authors" className="input" /></div>
                <div><label className="label">{t("Penerbit")}</label><input name="publisher" className="input" /></div>
                <div><label className="label">ISBN</label><input name="isbn" className="input font-mono" /></div>
                <div><label className="label">{t("Jumlah")}</label><input name="quantity" type="number" min={1} defaultValue={1} className="input" /></div>
                <div><label className="label">{t("Harga satuan (Rp)")}</label><input name="unitPrice" type="number" min={0} className="input" /></div>
                <div><label className="label">{t("Anggaran")}</label><select name="fundId" className="input" defaultValue=""><option value="">—</option>{funds.map((f) => <option key={f.id} value={f.id}>{t("{name} (sisa {amt})", { name: f.name, amt: rupiah(f.remaining) })}</option>)}</select></div>
              </div>
            </StateForm>
          </div>

          {reqs.requests.length > 0 && (
            <div className="card">
              <p className="mb-2 text-sm font-semibold">{t("Dari usulan anggota ({n})", { n: reqs.requests.length })}</p>
              <ul className="space-y-2">
                {reqs.requests.map((r) => (
                  <li key={r.id}>
                    <form action={lineFromRequestAction} className="flex flex-wrap items-center gap-2 text-sm">
                      <input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="requestId" value={r.id} />
                      <span className="min-w-48 flex-1"><b>{r.title}</b>{r.author ? ` — ${r.author}` : ""} <span className="text-xs" style={{ color: "var(--muted)" }}>{t("oleh {name}", { name: r.requester })}</span></span>
                      <input name="unitPrice" type="number" min={0} placeholder={t("Harga")} className="input !w-28" />
                      <select name="fundId" className="input !w-40" defaultValue=""><option value="">{t("Anggaran…")}</option>{funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
                      <button className="btn-secondary !px-2 !py-1 text-xs" type="submit">{t("+ Masukkan")}</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card">
            <StateForm action={placeOrderAction} submit={t("Kirim pesanan")}>
              <input type="hidden" name="orderId" value={order.id} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="force" /> {t("Abaikan pengecekan anggaran")}</label>
            </StateForm>
          </div>
        </>
      )}

      {(draft || order.status === "ORDERED") && (
        <form action={cancelOrderAction}><input type="hidden" name="orderId" value={order.id} /><button className="text-sm text-red-600" type="submit">{t("Batalkan pesanan")}</button></form>
      )}

      <section>
        <h2 className="mb-2 font-semibold">{t("Faktur pesanan ini")}</h2>
        <ul className="mb-3 space-y-1 text-sm">{invoices.map((i) => <li key={i.id}><b className="font-mono">{i.number}</b> · {rupiah(i.total)}{i.paidAt ? t(" · lunas") : ""}</li>)}{invoices.length === 0 && <li style={{ color: "var(--muted)" }}>{t("Belum ada faktur.")}</li>}</ul>
        <div className="card">
          <StateForm action={addInvoiceAction} submit={t("Catat faktur")}>
            <input type="hidden" name="orderId" value={order.id} />
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label">{t("Nomor faktur *")}</label><input name="number" required className="input" /></div>
              <div><label className="label">{t("Tanggal")}</label><input name="invoiceDate" type="date" className="input" /></div>
              <div><label className="label">{t("Total (Rp)")}</label><input name="total" type="number" min={0} defaultValue={d.total} className="input" /></div>
            </div>
          </StateForm>
        </div>
      </section>
    </div>
  );
}
