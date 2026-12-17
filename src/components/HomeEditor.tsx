"use client";

import { useActionState, useState } from "react";
import { useT } from "./I18n";
import { SERVICE_KEYS, type HomeConfig, type SectionKey, type ServiceKey } from "@/lib/homeconfig";
import { BLOCK_LABEL, type Block } from "@/lib/blocks";
import { BlocksEditor } from "./BlocksEditor";
import { saveHomeAction, type State } from "@/app/kelola/actions";

const SECTION_LABEL: Record<SectionKey, string> = {
  carousel: "Carousel sorotan", services: "Menu layanan", newest: "Koleksi terbaru", subjects: "Jelajah subjek",
  popular: "Terpopuler & rak pilihan", news: "Info & pengumuman", about: "Tentang kami", visit: "Kunjungi kami (alamat & jam buka)", cta: "Ajakan usulkan buku",
};
const SERVICE_LABEL: Record<ServiceKey, string> = {
  catalog: "Cari katalog", newest: "Koleksi baru", popular: "Terpopuler", shelves: "Rak Pilihan", suggest: "Usulkan buku", guest: "Buku Tamu", account: "Akun saya", kiosk: "Pinjam mandiri (kiosk)",
};

export function HomeEditor({ initial }: { initial: HomeConfig }) {
  const t = useT();
  const [h, setH] = useState<HomeConfig>(initial);
  const [state, formAction, pending] = useActionState<State, FormData>(saveHomeAction, {});
  const set = (p: Partial<HomeConfig>) => setH((x) => ({ ...x, ...p }));
  const contact = (p: Partial<HomeConfig["contact"]>) => setH((x) => ({ ...x, contact: { ...x.contact, ...p } }));
  // blok ditambah/dihapus → daftar bagian beranda ikut disinkronkan
  const setBlocks = (blocks: Block[]) => setH((x) => {
    const keep = new Set(blocks.map((b) => `block:${b.id}`));
    const sections = x.sections.filter((s) => !s.key.startsWith("block:") || keep.has(s.key));
    for (const b of blocks) if (!sections.some((s) => s.key === `block:${b.id}`)) sections.push({ key: `block:${b.id}`, show: b.show });
    return { ...x, blocks, sections };
  });
  const sectionLabel = (key: string) => {
    if (!key.startsWith("block:")) return t(SECTION_LABEL[key as SectionKey]);
    const b = h.blocks.find((y) => `block:${y.id}` === key);
    return b ? `✦ ${b.title || t(BLOCK_LABEL[b.type])}` : key;
  };
  const move = (i: number, d: number) => setH((x) => { const a = [...x.sections]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, sections: a }; });
  const text = (label: string, value: string | undefined, on: (v: string) => void, opts: { area?: boolean; ph?: string; max?: number } = {}) => (
    <div className={opts.area ? "sm:col-span-2" : ""}>
      <label className="label">{t(label)}</label>
      {opts.area
        ? <textarea rows={3} value={value ?? ""} maxLength={opts.max} onChange={(e) => on(e.target.value)} className="input" placeholder={opts.ph} />
        : <input value={value ?? ""} maxLength={opts.max} onChange={(e) => on(e.target.value)} className="input" placeholder={opts.ph} />}
    </div>
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="json" value={JSON.stringify(h)} />

      <div className="card space-y-4">
        <p className="font-semibold">{t("Bagian atas beranda (hero)")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {text("Judul besar (kosongkan = bawaan)", h.heroTitle, (v) => set({ heroTitle: v }), { max: 100 })}
          {text("Teks di bawah judul (kosongkan = tagline)", h.heroSubtitle, (v) => set({ heroSubtitle: v }), { max: 240 })}
          <div>
            <label className="label">{t("Gaya latar")}</label>
            <select value={h.heroStyle} onChange={(e) => set({ heroStyle: e.target.value as HomeConfig["heroStyle"] })} className="input">
              <option value="gradient">{t("Gradien warna tema")}</option><option value="solid">{t("Warna polos")}</option><option value="image">{t("Foto latar")}</option>
            </select>
          </div>
          {h.heroStyle === "image" && text("Foto latar (URL)", h.heroImage, (v) => set({ heroImage: v }), { ph: "https://…/foto.jpg" })}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={h.showStats} onChange={(e) => set({ showStats: e.target.checked })} /> {t("Tampilkan angka statistik")}</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={h.showHeroCovers} onChange={(e) => set({ showHeroCovers: e.target.checked })} /> {t("Tampilkan tumpukan sampul buku")}</label>
        </div>
      </div>

      <div className="card space-y-3">
        <div>
          <p className="font-semibold">{t("Bagian beranda")}</p>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Atur urutan dan pilih bagian mana yang tampil.")}</p>
        </div>
        <ul className="space-y-1.5">
          {h.sections.map((s, i) => (
            <li key={s.key} className="flex items-center gap-3 rounded-xl border px-3 py-2" style={{ borderColor: "var(--line)", opacity: s.show ? 1 : 0.55 }}>
              <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={s.show} onChange={(e) => setH((x) => ({ ...x, sections: x.sections.map((y, j) => (j === i ? { ...y, show: e.target.checked } : y)) }))} />
                <span className="truncate">{sectionLabel(s.key)}</span>
              </label>
              <button type="button" className="btn-secondary !px-2 !py-1 text-xs" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t("Naikkan")}>↑</button>
              <button type="button" className="btn-secondary !px-2 !py-1 text-xs" onClick={() => move(i, 1)} disabled={i === h.sections.length - 1} aria-label={t("Turunkan")}>↓</button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card space-y-3">
        <div>
          <p className="font-semibold">{t("Bagian tambahan (blok konten)")}</p>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Tambahkan bagian sendiri di beranda: teks, gambar + teks, tautan, galeri, FAQ, video, kutipan, banner. Urutannya diatur di daftar “Bagian beranda” di atas (ditandai ✦).")}</p>
        </div>
        <BlocksEditor blocks={h.blocks} onChange={setBlocks} />
      </div>

      <div className="card space-y-3">
        <p className="font-semibold">{t("Menu layanan yang ditampilkan")}</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {SERVICE_KEYS.map((k) => (
            <label key={k} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={h.services.includes(k)} onChange={(e) => set({ services: e.target.checked ? SERVICE_KEYS.filter((x) => x === k || h.services.includes(x)) : h.services.filter((x) => x !== k) })} />
              {t(SERVICE_LABEL[k])}
            </label>
          ))}
        </div>
        <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Misalnya matikan “Pinjam mandiri” bila perpusmu belum memakai kiosk.")}</p>
      </div>

      <div className="card grid gap-3 sm:grid-cols-2">
        <p className="font-semibold sm:col-span-2">{t("Teks tambahan")}</p>
        {text("Judul “Tentang kami”", h.aboutTitle, (v) => set({ aboutTitle: v }), { max: 80 })}
        <div />
        {text("Isi “Tentang kami” (aktifkan bagiannya di atas)", h.aboutText, (v) => set({ aboutText: v }), { area: true, max: 1200 })}
        {text("Judul ajakan (kosongkan = bawaan)", h.ctaTitle, (v) => set({ ctaTitle: v }), { max: 90 })}
        {text("Teks ajakan (kosongkan = bawaan)", h.ctaText, (v) => set({ ctaText: v }), { max: 240 })}
      </div>

      <div className="card grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <p className="font-semibold">{t("Alamat, jam buka & kontak")}</p>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t("Tampil di bagian “Kunjungi kami”. Kosongkan semuanya bila tak ingin menampilkannya.")}</p>
        </div>
        {text("Alamat", h.contact.address, (v) => contact({ address: v }), { area: true, max: 240 })}
        {text("Jam buka (satu baris per hari)", h.contact.hours, (v) => contact({ hours: v }), { area: true, max: 240, ph: "Senin–Jumat 08.00–16.00\nSabtu 09.00–13.00" })}
        {text("Telepon", h.contact.phone, (v) => contact({ phone: v }), { max: 30 })}
        {text("WhatsApp (nomor)", h.contact.whatsapp, (v) => contact({ whatsapp: v }), { max: 20, ph: "0812…" })}
        {text("Email", h.contact.email, (v) => contact({ email: v }), { max: 80 })}
        {text("Instagram (nama akun)", h.contact.instagram, (v) => contact({ instagram: v }), { max: 40, ph: "@namaperpus" })}
        {text("Tautan peta (Google Maps)", h.contact.mapUrl, (v) => contact({ mapUrl: v }), { ph: "https://maps.app.goo.gl/…" })}
      </div>

      {state.error && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{state.error}</p>}
      {state.message && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--success) 12%, transparent)", color: "var(--success)" }}>{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary">{pending ? t("Menyimpan…") : t("Simpan pengaturan beranda")}</button>
    </form>
  );
}
