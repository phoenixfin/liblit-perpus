"use client";

import { useActionState, useState } from "react";
import { useT } from "./I18n";
import { BlocksEditor } from "./BlocksEditor";
import type { Page } from "@/lib/blocks";
import { savePagesAction, type State } from "@/app/kelola/actions";

// Halaman buatan perpus: judul + susunan blok. Alamatnya /halaman/<slug>; bisa muncul di menu dan footer.
export function PagesEditor({ initial }: { initial: Page[] }) {
  const t = useT();
  const [pages, setPages] = useState<Page[]>(initial);
  const [open, setOpen] = useState(0);
  const [state, formAction, pending] = useActionState<State, FormData>(savePagesAction, {});
  const patch = (i: number, p: Partial<Page>) => setPages((x) => x.map((y, j) => (j === i ? { ...y, ...p } : y)));
  const add = () => { setPages((x) => [...x, { slug: "", title: t("Halaman baru"), blocks: [], nav: true, footer: true }]); setOpen(pages.length); };

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="json" value={JSON.stringify(pages)} />
      {pages.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>{t("Belum ada halaman. Contoh: Tentang kami, Aturan peminjaman, Layanan anak, Sejarah.")}</p>}
      {pages.map((p, i) => (
        <div key={i} className="card !p-0">
          <button type="button" className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            <span className="font-semibold">{p.title || t("(tanpa judul)")}<span className="ml-2 font-mono text-xs font-normal" style={{ color: "var(--muted)" }}>/halaman/{p.slug || "…"}</span></span>
            <span aria-hidden>{open === i ? "−" : "+"}</span>
          </button>
          {open === i && (
            <div className="space-y-4 border-t px-5 py-4" style={{ borderColor: "var(--line)" }}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">{t("Judul halaman")}</label><input className="input" maxLength={80} value={p.title} onChange={(e) => patch(i, { title: e.target.value })} /></div>
                <div><label className="label">{t("Alamat (kosong = otomatis dari judul)")}</label><input className="input font-mono" maxLength={40} value={p.slug} onChange={(e) => patch(i, { slug: e.target.value })} placeholder="tentang-kami" /></div>
                <div className="sm:col-span-2"><label className="label">{t("Deskripsi singkat (di bawah judul)")}</label><input className="input" maxLength={200} value={p.desc ?? ""} onChange={(e) => patch(i, { desc: e.target.value })} /></div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.nav} onChange={(e) => patch(i, { nav: e.target.checked })} /> {t("Tampilkan di menu atas")}</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.footer} onChange={(e) => patch(i, { footer: e.target.checked })} /> {t("Tampilkan di footer")}</label>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">{t("Isi halaman")}</p>
                <BlocksEditor blocks={p.blocks} onChange={(b) => patch(i, { blocks: b })} max={20} />
              </div>
              <button type="button" className="btn-danger text-sm" onClick={() => { if (confirm(t("Hapus halaman ini?"))) { setPages((x) => x.filter((_, j) => j !== i)); setOpen(-1); } }}>{t("Hapus halaman")}</button>
            </div>
          )}
        </div>
      ))}
      {pages.length < 8 && <button type="button" className="btn-secondary" onClick={add}>+ {t("Tambah halaman")}</button>}
      {state.error && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{state.error}</p>}
      {state.message && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--success) 12%, transparent)", color: "var(--success)" }}>{state.message}</p>}
      <div><button type="submit" disabled={pending} className="btn-primary">{pending ? t("Menyimpan…") : t("Simpan halaman")}</button></div>
    </form>
  );
}
