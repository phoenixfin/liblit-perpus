"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { myListAction } from "@/app/akun/actions";
import type { MyList } from "@/lib/hub";

// Daftar bacaan pribadi di halaman Akun: buat, hapus, keluarkan judul. Hanya terlihat oleh pemiliknya.
export function MyLists({ lists }: { lists: MyList[] }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string }>) => start(async () => { const r = await fn(); setErr(r.error ?? null); });
  return (
    <div className="space-y-3">
      {lists.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>Belum ada daftar. Buka halaman sebuah buku lalu pilih “Simpan ke daftar”, atau buat daftar kosong di bawah.</p>}
      {lists.map((l) => (
        <details key={l.id} className="rounded-lg border px-3 py-2" style={{ borderColor: "var(--line)" }}>
          <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium"><span>{l.title} <span className="text-xs font-normal" style={{ color: "var(--muted)" }}>· {l.count} judul</span></span></summary>
          <ul className="mt-2 space-y-1">
            {l.items.map((i) => (
              <li key={i.biblioId} className="flex items-center justify-between gap-2 text-sm">
                <Link href={`/buku/${i.biblioId}`} className="min-w-0 truncate underline" style={{ color: "var(--accent)" }}>{i.title}</Link>
                <button type="button" disabled={busy} className="text-xs text-red-600" onClick={() => run(() => myListAction("remove", { listId: l.id, biblioId: i.biblioId }))}>keluarkan</button>
              </li>
            ))}
            {l.items.length === 0 && <li className="text-xs" style={{ color: "var(--muted)" }}>Kosong.</li>}
          </ul>
          <button type="button" disabled={busy} className="mt-2 text-xs text-red-600" onClick={() => { if (confirm("Hapus daftar ini?")) run(() => myListAction("del", { listId: l.id })); }}>Hapus daftar</button>
        </details>
      ))}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) run(async () => { const r = await myListAction("create", { title: name }); if (!r.error) setName(""); return r; }); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Nama daftar baru, mis. Mau dibaca" className="input max-w-xs" />
        <button className="btn-secondary" disabled={busy} type="submit">Buat daftar</button>
      </form>
      {err && <p className="text-sm" style={{ color: "var(--danger)" }}>{err}</p>}
    </div>
  );
}
