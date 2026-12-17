"use client";

import { useState } from "react";
import { StateForm } from "./StateForm";
import { saveWaAction, testWaAction } from "@/app/kelola/actions";
import type { LibraryPolicy } from "@/lib/hub";

// Gateway WhatsApp milik perpus ini (pengiriman otomatis). Token tersimpan terenkripsi di hub & tak pernah ditampilkan lagi.
export function WaForm({ wa }: { wa: NonNullable<LibraryPolicy["wa"]> }) {
  const [provider, setProvider] = useState<string>(wa.provider);
  return (
    <div className="space-y-4">
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        Opsional. Tanpa ini, gunakan tombol <b>WA</b> manual di Ringkasan/Sirkulasi. Dengan gateway sendiri, pengingat jatuh tempo, terlambat, buku pesanan siap, dan tarik kembali terkirim otomatis ke anggota yang nomornya terisi. Nomor anggota dikirim ke penyedia gateway yang Anda pilih — beri tahu anggota.
      </p>
      <p className="text-sm">Status: {wa.configured ? <b style={{ color: "var(--success)" }}>aktif ({wa.provider})</b> : <b style={{ color: "var(--muted)" }}>belum diatur</b>}</p>
      <StateForm action={saveWaAction} submit="Simpan gateway">
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Penyedia</label>
            <select name="provider" value={provider} onChange={(e) => setProvider(e.target.value)} className="input"><option value="fonnte">Fonnte</option><option value="webhook">Webhook kustom (JSON)</option></select></div>
          <div><label className="label">Token {wa.configured && <span style={{ color: "var(--muted)" }}>(kosongkan = pakai yang tersimpan)</span>}</label>
            <input name="token" type="password" autoComplete="off" className="input font-mono" placeholder={wa.configured ? "••••••••" : ""} /></div>
          {provider === "webhook" && (
            <div className="sm:col-span-2"><label className="label">URL webhook (https)</label>
              <input name="url" defaultValue={wa.url} className="input font-mono" placeholder="https://gateway.contoh.id/kirim" />
              <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Menerima POST {`{"to":"62812…","message":"…"}`} dengan header Authorization: Bearer &lt;token&gt;.</p></div>
          )}
          {wa.configured && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="clear" /> Hapus gateway & matikan pengiriman otomatis</label>}
        </div>
      </StateForm>
      {wa.configured && (
        <StateForm action={testWaAction} submit="Kirim pesan uji">
          <div><label className="label">Nomor tujuan uji (nomor Anda sendiri)</label><input name="phone" inputMode="tel" className="input max-w-xs font-mono" placeholder="0812…" required /></div>
        </StateForm>
      )}
    </div>
  );
}
