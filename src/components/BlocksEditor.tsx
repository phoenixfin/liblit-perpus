"use client";

import { useState } from "react";
import { useT } from "./I18n";
import { BLOCK_LABEL, BLOCK_TYPES, ITEM_FIELDS, emptyBlock, type Block, type BlockItem, type BlockType } from "@/lib/blocks";

// Editor blok konten — dipakai untuk bagian tambahan di beranda dan untuk isi halaman buatan.
export function BlocksEditor({ blocks, onChange, max = 12 }: { blocks: Block[]; onChange: (b: Block[]) => void; max?: number }) {
  const t = useT();
  const [kind, setKind] = useState<BlockType>("text");
  const patch = (i: number, p: Partial<Block>) => onChange(blocks.map((b, j) => (j === i ? { ...b, ...p } : b)));
  const move = (i: number, d: number) => { const a = [...blocks]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  const field = (label: string, value: string | undefined, on: (v: string) => void, o: { area?: boolean; ph?: string; max?: number } = {}) => (
    <div className={o.area ? "sm:col-span-2" : ""}>
      <label className="label">{t(label)}</label>
      {o.area
        ? <textarea rows={4} value={value ?? ""} maxLength={o.max} onChange={(e) => on(e.target.value)} className="input" placeholder={o.ph} />
        : <input value={value ?? ""} maxLength={o.max} onChange={(e) => on(e.target.value)} className="input" placeholder={o.ph} />}
    </div>
  );
  const items = (b: Block, i: number) => {
    const f = ITEM_FIELDS[b.type]; if (!f) return null;
    const list = b.items ?? [];
    const setItem = (k: number, p: Partial<BlockItem>) => patch(i, { items: list.map((x, j) => (j === k ? { ...x, ...p } : x)) });
    return (
      <div className="space-y-2 sm:col-span-2">
        {list.map((it, k) => (
          <div key={k} className="grid gap-2 rounded-xl border p-2.5 sm:grid-cols-[1fr_1fr_1fr_auto]" style={{ borderColor: "var(--line)" }}>
            <input className="input" value={it.a ?? ""} onChange={(e) => setItem(k, { a: e.target.value })} placeholder={t(f.a)} aria-label={t(f.a)} />
            {f.b && (b.type === "faq"
              ? <textarea className="input sm:col-span-1" rows={2} value={it.b ?? ""} onChange={(e) => setItem(k, { b: e.target.value })} placeholder={t(f.b)} aria-label={t(f.b)} />
              : <input className="input" value={it.b ?? ""} onChange={(e) => setItem(k, { b: e.target.value })} placeholder={t(f.b)} aria-label={t(f.b)} />)}
            {f.c ? <input className="input" value={it.c ?? ""} onChange={(e) => setItem(k, { c: e.target.value })} placeholder={t(f.c)} aria-label={t(f.c)} /> : <span className="hidden sm:block" />}
            <button type="button" className="btn-danger !px-3 !py-1 text-xs" onClick={() => patch(i, { items: list.filter((_, j) => j !== k) })} aria-label={t("Hapus")}>✕</button>
          </div>
        ))}
        {list.length < f.max && <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => patch(i, { items: [...list, {}] })}>+ {t("Tambah baris")}</button>}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {blocks.length === 0 && <p className="rounded-xl border border-dashed p-4 text-center text-sm" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>{t("Belum ada blok. Tambahkan teks, gambar, tautan, galeri, FAQ, video, kutipan, atau banner.")}</p>}
      {blocks.map((b, i) => (
        <div key={b.id} className="rounded-2xl border p-3.5" style={{ borderColor: "var(--line)", opacity: b.show ? 1 : 0.6, background: "var(--surface)" }}>
          <div className="mb-2.5 flex items-center gap-2">
            <label className="flex flex-1 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={b.show} onChange={(e) => patch(i, { show: e.target.checked })} />
              {t(BLOCK_LABEL[b.type])}
            </label>
            <button type="button" className="btn-secondary !px-2 !py-1 text-xs" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("Naikkan")}>↑</button>
            <button type="button" className="btn-secondary !px-2 !py-1 text-xs" disabled={i === blocks.length - 1} onClick={() => move(i, 1)} aria-label={t("Turunkan")}>↓</button>
            <button type="button" className="btn-danger !px-2.5 !py-1 text-xs" onClick={() => onChange(blocks.filter((_, j) => j !== i))}>{t("Hapus")}</button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {b.type !== "quote" && b.type !== "video" && field("Judul", b.title, (v) => patch(i, { title: v }), { max: 100 })}
            {b.type === "video" && <>{field("Judul (opsional)", b.title, (v) => patch(i, { title: v }), { max: 100 })}{field("Alamat video (YouTube / Vimeo)", b.url, (v) => patch(i, { url: v }), { ph: "https://www.youtube.com/watch?v=…" })}</>}
            {(b.type === "text" || b.type === "imageText") && field("Isi", b.body, (v) => patch(i, { body: v }), { area: true, max: b.type === "text" ? 4000 : 2000 })}
            {b.type === "quote" && <>{field("Kutipan", b.body, (v) => patch(i, { body: v }), { area: true, max: 400 })}{field("Sumber (opsional)", b.who, (v) => patch(i, { who: v }), { max: 80 })}</>}
            {b.type === "banner" && field("Teks pendukung", b.body, (v) => patch(i, { body: v }), { max: 240 })}
            {b.type === "imageText" && field("Foto (URL)", b.image, (v) => patch(i, { image: v }), { ph: "https://…/foto.jpg" })}
            {b.type === "text" && (
              <div><label className="label">{t("Rata teks")}</label>
                <select className="input" value={b.align ?? "left"} onChange={(e) => patch(i, { align: e.target.value as Block["align"] })}><option value="left">{t("Kiri")}</option><option value="center">{t("Tengah")}</option></select></div>
            )}
            {b.type === "imageText" && (
              <div><label className="label">{t("Posisi foto")}</label>
                <select className="input" value={b.side ?? "right"} onChange={(e) => patch(i, { side: e.target.value as Block["side"] })}><option value="right">{t("Kanan")}</option><option value="left">{t("Kiri")}</option></select></div>
            )}
            {b.type === "banner" && (
              <div><label className="label">{t("Warna")}</label>
                <select className="input" value={b.tone ?? "primary"} onChange={(e) => patch(i, { tone: e.target.value as Block["tone"] })}><option value="primary">{t("Warna tema")}</option><option value="accent">{t("Aksen")}</option><option value="dark">{t("Gelap")}</option></select></div>
            )}
            {(b.type === "imageText" || b.type === "banner") && <>{field("Teks tombol (opsional)", b.ctaLabel, (v) => patch(i, { ctaLabel: v }), { max: 40 })}{field("Tautan tombol", b.ctaHref, (v) => patch(i, { ctaHref: v }), { ph: "/katalog atau https://…" })}</>}
            {items(b, i)}
          </div>
        </div>
      ))}
      {blocks.length < max && (
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto" value={kind} onChange={(e) => setKind(e.target.value as BlockType)} aria-label={t("Jenis blok")}>
            {BLOCK_TYPES.map((k) => <option key={k} value={k}>{t(BLOCK_LABEL[k])}</option>)}
          </select>
          <button type="button" className="btn-secondary" onClick={() => onChange([...blocks, emptyBlock(kind)])}>+ {t("Tambah blok")}</button>
        </div>
      )}
    </div>
  );
}
