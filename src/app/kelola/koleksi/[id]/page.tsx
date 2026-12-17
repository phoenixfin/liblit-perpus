import Link from "next/link";
import { notFound } from "next/navigation";
import { getBiblioDetail, getMasters, getConfig } from "@/lib/hub";
import { editBiblioAction, searchAuthoritiesAction, addCopiesAction, updateItemAction, deleteItemAction, deleteReviewAction, moveItemAction } from "../../actions";
import { BiblioForm } from "@/components/BiblioForm";
import { StateForm } from "@/components/StateForm";
import { getT } from "@/lib/i18n";

export default async function BiblioDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getT();
  let detail;
  try {
    detail = await getBiblioDetail(id);
  } catch {
    notFound();
  }
  const [masters, cfg] = await Promise.all([getMasters(), getConfig()]);
  const b = detail.biblio;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/kelola/koleksi" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Kembali ke koleksi")}</Link>
        <h1 className="mt-1 text-xl font-bold">{b.title}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {t("{a}/{b} eksemplar tersedia", { a: detail.availability.available, b: detail.availability.total })}
        </p>
      </div>

      {/* Kelola eksemplar */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">{t("Eksemplar")}</h2>
          <Link href={`/kelola/koleksi/${id}/label`} className="text-sm" style={{ color: "var(--accent)" }}>{t("Cetak label 🏷️")}</Link>
        </div>
        <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left" style={{ background: "var(--line)" }}>
                <th className="px-3 py-2">{t("Barcode")}</th><th className="px-3 py-2">{t("No. panggil")}</th>
                <th className="px-3 py-2">{t("Lokasi")}</th><th className="px-3 py-2">{t("Status")}</th><th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {detail.items.map((it) => (
                <tr key={it.id} className="border-t align-top" style={{ borderColor: "var(--line)" }}>
                  <td className="px-3 py-2 font-mono text-xs">{it.barcode}</td>
                  <td className="px-3 py-2 text-xs">{it.callNumber || "—"}</td>
                  <td className="px-3 py-2 text-xs">{it.location || it.shelfLocation || "—"}</td>
                  <td className="px-3 py-2 text-xs">{it.status === "TERSEDIA" ? t("Tersedia") : it.status}</td>
                  <td className="px-3 py-2">
                    <details>
                      <summary className="cursor-pointer text-xs" style={{ color: "var(--accent)" }}>{t("Sunting")}</summary>
                      <form action={updateItemAction} className="mt-2 grid gap-2 sm:grid-cols-2">
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="biblioId" value={id} />
                        <input name="callNumber" defaultValue={it.callNumber ?? ""} placeholder={t("No. panggil")} className="input" />
                        <input name="inventoryCode" placeholder={t("Kode inventaris")} className="input" />
                        <select name="collectionTypeId" className="input" defaultValue=""><option value="">{t("Tipe koleksi…")}</option>{masters.collectionTypes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                        <select name="locationId" className="input" defaultValue=""><option value="">{t("Lokasi…")}</option>{masters.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
                        <select name="itemStatusId" className="input" defaultValue=""><option value="">{t("Status eksemplar…")}</option>{masters.itemStatuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                        <input name="shelfLocation" defaultValue={it.shelfLocation ?? ""} placeholder={t("Rak (teks)")} className="input" />
                        <div className="flex gap-2 sm:col-span-2">
                          <button className="btn-secondary" type="submit">{t("Simpan")}</button>
                        </div>
                      </form>
                      <form action={deleteItemAction} className="mt-1">
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="biblioId" value={id} />
                        <button className="text-xs text-red-600" type="submit">{t("Hapus eksemplar")}</button>
                      </form>
                      <div className="mt-3 border-t pt-2" style={{ borderColor: "var(--line)" }}>
                        <p className="mb-1 text-xs" style={{ color: "var(--muted)" }}>{t("Salah judul? Pindahkan eksemplar ini ke judul lain (ID judul dari URL halaman kelolanya, atau ISBN).")}</p>
                        <StateForm action={moveItemAction} submit={t("Pindahkan")}>
                          <input type="hidden" name="id" value={it.id} />
                          <input type="hidden" name="biblioId" value={id} />
                          <input name="target" className="input" placeholder={t("ID judul tujuan / ISBN")} />
                        </StateForm>
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card mt-3">
          <p className="mb-2 text-sm font-semibold">{t("Tambah eksemplar")}</p>
          <StateForm action={addCopiesAction} submit={t("Tambah eksemplar")}>
            <input type="hidden" name="biblioId" value={id} />
            <div className="grid gap-2 sm:grid-cols-2">
              <div><label className="label">{t("Jumlah")}</label><input name="copies" type="number" min={1} max={50} defaultValue={1} className="input" /></div>
              <div><label className="label">{t("Tipe koleksi")}</label><select name="collectionTypeId" className="input" defaultValue={masters.collectionTypes.find((c) => c.isDefault)?.id ?? ""}><option value="">—</option>{masters.collectionTypes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><label className="label">{t("Lokasi")}</label><select name="locationId" className="input" defaultValue=""><option value="">—</option>{masters.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
              <div><label className="label">{t("Rak (teks)")}</label><input name="shelfLocation" className="input" /></div>
            </div>
          </StateForm>
        </div>
      </section>

      {/* Moderasi ulasan */}
      {detail.reviews.list.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">{t("Ulasan ({n}{avg})", { n: detail.reviews.count, avg: detail.reviews.avg != null ? ` · ⭐ ${detail.reviews.avg.toFixed(1)}` : "" })}</h2>
          <ul className="space-y-2">
            {detail.reviews.list.map((rv) => (
              <li key={rv.id} className="flex items-start justify-between gap-2 rounded-lg border p-3 text-sm" style={{ borderColor: "var(--line)" }}>
                <span><b>{rv.name}</b>{rv.rating != null ? ` · ${"★".repeat(rv.rating)}` : ""}{rv.body ? <span className="block" style={{ color: "var(--muted)" }}>{rv.body}</span> : null}</span>
                <form action={deleteReviewAction}><input type="hidden" name="id" value={rv.id} /><input type="hidden" name="biblioId" value={id} /><button className="shrink-0 text-xs text-red-600" type="submit">{t("Hapus")}</button></form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Sunting metadata */}
      <section>
        <h2 className="mb-2 font-semibold">{t("Sunting metadata judul")}</h2>
        <p className="mb-3 text-xs" style={{ color: "var(--muted)" }}>
          {t("Metadata ini milik pool bersama aliansi — perubahan berlaku untuk semua perpus yang memakai judul yang sama.")}
        </p>
        <BiblioForm
          action={editBiblioAction}
          masters={masters}
          config={cfg.catalogConfig}
          search={searchAuthoritiesAction}
          mode="edit"
          initial={{
            biblioId: b.id, title: b.title, subtitle: b.subtitle ?? undefined, sor: b.sor ?? undefined,
            isbn: b.isbn ?? undefined, edition: b.edition ?? undefined, publisher: b.publisher ?? undefined,
            pubPlace: b.pubPlace ?? undefined, publishYear: b.publishYear, collation: b.collation ?? undefined,
            seriesTitle: b.seriesTitle ?? undefined, language: b.language, gmd: b.gmd,
            contentType: b.contentType ?? undefined, mediaType: b.mediaType ?? undefined, carrierType: b.carrierType ?? undefined,
            frequency: b.frequency ?? undefined, genre: b.genre ?? undefined, ddc: b.ddc ?? undefined,
            classification: b.classification ?? undefined, callNumber: b.callNumber ?? undefined,
            description: b.description ?? undefined, specDetail: b.specDetail ?? undefined, coverUrl: b.coverUrl ?? undefined,
            isLocalIndie: b.isLocalIndie, tags: b.tags ?? undefined, mediaData: b.mediaData ?? undefined, authorList: b.authorList, topicList: b.topicList,
          }}
        />
      </section>
    </div>
  );
}
