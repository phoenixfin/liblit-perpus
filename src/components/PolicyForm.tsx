"use client";

import { useState } from "react";
import { StateForm } from "./StateForm";
import { savePolicyAction } from "@/app/kelola/actions";
import type { LibraryPolicy, MemberField } from "@/lib/hub";
import { useT } from "@/components/I18n";

export function PolicyForm({ policy }: { policy: LibraryPolicy }) {
  const t = useT();
  const [fields, setFields] = useState<MemberField[]>(policy.memberFields);
  const upd = (i: number, patch: Partial<MemberField>) => setFields((f) => f.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <StateForm action={savePolicyAction} submit={t("Simpan kebijakan")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">{t("Batas ambil buku hold (hari)")}</label><input name="holdPickupDays" type="number" min={1} defaultValue={policy.holdPickupDays} className="input" /></div>
        <div><label className="label">{t("Biaya ganti buku hilang default (Rp)")}</label><input name="lostFeeDefault" type="number" min={0} defaultValue={policy.lostFeeDefault} className="input" /></div>
        <div><label className="label">{t("Blokir pinjam bila telat lebih dari N hari (0 = mati)")}</label><input name="autoBlockOverdueDays" type="number" min={0} defaultValue={policy.autoBlockOverdueDays} className="input" /></div>
        <div><label className="label">{t("Blokir pinjam bila saldo denda ≥ Rp (0 = mati)")}</label><input name="autoBlockFineLimit" type="number" min={0} defaultValue={policy.autoBlockFineLimit} className="input" /></div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="finesEnabled" defaultChecked={policy.finesEnabled} /> {t("Denda aktif")}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="xbLend" defaultChecked={policy.xbLend} /> {t("Bersedia meminjamkan ke perpus lain (antar-perpustakaan)")}</label>
        <div><label className="label">{t("Lama pinjam untuk perpus peminjam (hari)")}</label><input name="xbLoanDays" type="number" min={3} defaultValue={policy.xbLoanDays} className="input" /></div>
      </div>

      <div className="space-y-2">
        <p className="label">{t("Templat pesan (email & WhatsApp) — placeholder:")} {"{nama} {judul} {perpus} {tanggal} {hari}"}</p>
        <div><label className="label">{t("Buku pesanan siap diambil")}</label><textarea name="tplReady" rows={3} defaultValue={policy.templates.ready} className="input" /></div>
        <div><label className="label">{t("Jatuh tempo hari ini")}</label><textarea name="tplDueToday" rows={3} defaultValue={policy.templates.dueToday} className="input" /></div>
        <div><label className="label">{t("Terlambat")}</label><textarea name="tplOverdue" rows={3} defaultValue={policy.templates.overdue} className="input" /></div>
      </div>

      <div>
        <p className="label">{t("Field kustom anggota")}</p>
        {fields.map((f, i) => (
          <div key={i} className="mb-2 grid gap-2 sm:grid-cols-[1fr_1.5fr_8rem_1.5fr_auto]">
            <input name="fieldKey" value={f.key} onChange={(e) => upd(i, { key: e.target.value })} placeholder={t("kode (mis. kelas)")} className="input font-mono" />
            <input name="fieldLabel" value={f.label} onChange={(e) => upd(i, { label: e.target.value })} placeholder={t("Label tampil")} className="input" />
            <select name="fieldType" value={f.type} onChange={(e) => upd(i, { type: e.target.value as MemberField["type"] })} className="input">
              <option value="text">{t("Teks")}</option><option value="number">{t("Angka")}</option><option value="date">{t("Tanggal")}</option><option value="select">{t("Pilihan")}</option>
            </select>
            <input name="fieldOptions" value={(f.options ?? []).join(", ")} onChange={(e) => upd(i, { options: e.target.value.split(",").map((o) => o.trim()) })} placeholder={t("opsi, dipisah koma (untuk Pilihan)")} className="input" />
            <button type="button" className="text-xs text-red-600" onClick={() => setFields((x) => x.filter((_, j) => j !== i))}>{t("Hapus")}</button>
          </div>
        ))}
        <button type="button" className="btn-secondary !px-3 !py-1 text-xs" onClick={() => setFields((x) => [...x, { key: "", label: "", type: "text" }])}>{t("+ Tambah field")}</button>
      </div>
    </StateForm>
  );
}
