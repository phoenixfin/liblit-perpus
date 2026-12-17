import { getConfig, getMasters } from "@/lib/hub";
import { StateForm } from "@/components/StateForm";
import { saveCatalogConfigAction, addCollectionTypeAction, delCollectionTypeAction, manageMasterAction } from "../actions";
import { STANDARD_FIELDS } from "@/lib/types";
import { isAdmin } from "@/lib/auth-site";
import { getT, type TFn } from "@/lib/i18n";

export default async function KatalogisasiPage() {
  const t = await getT();
  if (!(await isAdmin())) return <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Halaman ini khusus Admin.")}</p>;
  const [cfg, masters] = await Promise.all([getConfig(), getMasters()]);
  const cc = cfg.catalogConfig;
  // tampilkan field custom yang ada + 3 baris kosong untuk menambah
  const rows = [...cc.customFields, ...Array(3).fill({ key: "", label: "", type: "text" })];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold">{t("Katalogisasi ⚙️")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {t("Atur form katalogisasi sesuai kebutuhan perpusmu — sistemnya sama, isiannya milikmu.")}
        </p>
      </div>

      <div className="card">
        <StateForm action={saveCatalogConfigAction} submit={t("Simpan pengaturan")}>
          {/* Field standar: tampil / wajib */}
          <div>
            <h2 className="font-bold">{t("Field standar")}</h2>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Pilih field mana yang tampil di form & mana yang wajib.")}</p>
            <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {STANDARD_FIELDS.map((f) => {
                const s = cc.standard[f.key] ?? { show: true, required: false };
                return (
                  <div key={f.key} className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-sm" style={{ borderColor: "var(--line)" }}>
                    <span>{t(f.label)}</span>
                    <span className="flex items-center gap-3 text-xs">
                      <input type="hidden" name="stdkey" value={f.key} />
                      <label className="flex items-center gap-1"><input type="checkbox" name={`show_${f.key}`} defaultChecked={s.show} /> {t("tampil")}</label>
                      <label className="flex items-center gap-1"><input type="checkbox" name={`req_${f.key}`} defaultChecked={s.required} /> {t("wajib")}</label>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Field bibliografi custom */}
          <div>
            <h2 className="font-bold">{t("Field custom milik perpus")}</h2>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Field tambahan (mis. “Kondisi Fisik”, “Sumber Hibah”). Kosongkan baris untuk mengabaikan.")}</p>
            <div className="mt-3 space-y-2">
              {rows.map((f, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto_1.2fr]">
                  <input name="cf_label" defaultValue={f.label} placeholder={t("Label (mis. Kondisi Fisik)")} className="input" />
                  <input name="cf_key" defaultValue={f.key} placeholder={t("kunci (kondisi_fisik)")} className="input font-mono text-xs" />
                  <select name="cf_type" defaultValue={f.type} className="input !w-auto">
                    <option value="text">{t("teks")}</option>
                    <option value="number">{t("angka")}</option>
                    <option value="select">{t("pilihan")}</option>
                  </select>
                  <input name="cf_options" defaultValue={f.options?.join(", ") || ""} placeholder={t("pilihan: a, b, c (bila tipe pilihan)")} className="input" />
                </div>
              ))}
            </div>
          </div>

          {/* Lokasi rak + barcode/label */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">{t("Lokasi rak (pisah baris/koma)")}</label>
              <textarea name="shelves" rows={3} defaultValue={cc.shelves.join("\n")} className="input" placeholder={"A-1\nA-2\nB-1"} />
            </div>
            <div className="space-y-3">
              <div>
                <label className="label">{t("Prefix barcode")}</label>
                <input name="barcodePrefix" defaultValue={cfg.library.barcodePrefix} className="input font-mono" />
              </div>
              <div>
                <label className="label">{t("Tata letak label")}</label>
                <select name="labelLayout" defaultValue={cc.labelLayout} className="input">
                  <option value="qr">{t("QR + teks")}</option>
                  <option value="grid">{t("Grid stiker")}</option>
                </select>
              </div>
            </div>
          </div>
        </StateForm>
      </div>

      {/* Tipe koleksi (dikelola langsung ke hub) */}
      <div className="card">
        <h2 className="font-bold">{t("Daftar tipe koleksi")}</h2>
        <ul className="mt-2 flex flex-wrap gap-2">
          {masters.collectionTypes.map((ct) => (
            <li key={ct.id} className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>
              {ct.name}
              <form action={delCollectionTypeAction} className="inline">
                <input type="hidden" name="id" value={ct.id} />
                <button className="ml-1 hover:opacity-70" type="submit" aria-label={t("Hapus {name}", { name: ct.name })}>✕</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addCollectionTypeAction} className="mt-3 flex gap-2">
          <input name="name" placeholder={t("mis. Referensi")} className="input" />
          <button className="btn-secondary shrink-0" type="submit">{t("+ Tambah")}</button>
        </form>
      </div>

      {/* Master lain: lokasi, status eksemplar, pemasok */}
      <div className="grid gap-4 sm:grid-cols-3">
        <MasterCard t={t} title={t("Lokasi/rak")} type="location" items={masters.locations} placeholder={t("mis. Rak A-1")} />
        <MasterCard t={t} title={t("Status eksemplar")} type="itemStatus" items={masters.itemStatuses} placeholder={t("mis. Referensi")} />
        <MasterCard t={t} title={t("Pemasok")} type="supplier" items={masters.suppliers} placeholder={t("mis. Toko Buku X")} />
      </div>
    </div>
  );
}

function MasterCard({ t, title, type, items, placeholder }: { t: TFn; title: string; type: string; items: { id: string; name: string }[]; placeholder: string }) {
  return (
    <div className="card">
      <h2 className="font-bold">{title}</h2>
      <ul className="mt-2 space-y-1">
        {items.map((m) => (
          <li key={m.id} className="flex items-center justify-between text-sm">
            <span>{m.name}</span>
            <form action={manageMasterAction} className="inline">
              <input type="hidden" name="type" value={type} />
              <input type="hidden" name="op" value="del" />
              <input type="hidden" name="id" value={m.id} />
              <button className="text-xs hover:opacity-70" type="submit" aria-label={t("Hapus {name}", { name: m.name })}>✕</button>
            </form>
          </li>
        ))}
        {items.length === 0 && <li className="text-xs" style={{ color: "var(--muted)" }}>{t("Belum ada.")}</li>}
      </ul>
      <form action={manageMasterAction} className="mt-3 flex gap-2">
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="op" value="add" />
        <input name="name" placeholder={placeholder} className="input" />
        <button className="btn-secondary shrink-0" type="submit">+</button>
      </form>
    </div>
  );
}
