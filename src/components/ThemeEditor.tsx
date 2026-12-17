"use client";

import { useActionState, useState } from "react";
import { useT } from "./I18n";
import { Icon } from "./Icon";
import { PhotoUpload } from "./CarouselEditor";
import { PRESETS, PRESET_KEYS, resolveColors, themeStyle, type Colors, type PresetKey } from "@/lib/theme";
import { FONT_KEYS, FONT_STACKS, LOOKS, NAV_KEYS, cleanDesign, designAttrs, type Design, type Link, type NavKey } from "@/lib/design";
import type { ThemeConfig } from "@/lib/types";
import { saveThemeAction, type State } from "@/app/kelola/actions";

const COLOR_FIELDS: [keyof Colors, string][] = [["primary", "Warna Primer"], ["primaryDark", "Primer Gelap"], ["accent", "Aksen"], ["bg", "Latar"], ["surface", "Kartu"]];
const NAV_LABEL: Record<NavKey, string> = { home: "Beranda", catalog: "Katalog", shelves: "Rak Pilihan", suggest: "Usulkan", guest: "Buku Tamu", account: "Akun" };
const hex6 = (v: string | undefined, fb: string) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : fb);

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="card space-y-4">
      <div>
        <p className="font-semibold">{title}</p>
        {hint && <p className="text-xs" style={{ color: "var(--muted)" }}>{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function ThemeEditor({ initial, siteUrl = "", slug = "" }: { initial: ThemeConfig; siteUrl?: string; slug?: string }) {
  const t = useT();
  const base = resolveColors({ ...initial, colors: initial.colors });
  const [d, setD] = useState<ThemeConfig>({ ...initial, preset: initial.preset ?? "hutan", radius: initial.radius ?? "soft", buttons: initial.buttons ?? "pill", colors: { primary: base.primary, primaryDark: base.primaryDark, accent: base.accent, bg: base.bg, surface: base.surface } });
  const [dz, setDz] = useState<Design>(() => cleanDesign(initial));
  const [site, setSite] = useState(siteUrl);
  const [state, formAction, pending] = useActionState<State, FormData>(saveThemeAction, {});
  const set = (p: Partial<ThemeConfig>) => setD((x) => ({ ...x, ...p }));
  const des = (p: Partial<Design>) => setDz((x) => ({ ...x, ...p }));
  const res = resolveColors(d);
  const pick = (k: PresetKey) => setD((x) => ({ ...x, preset: k, colors: { ...PRESETS[k].colors } }));
  const merged: ThemeConfig = { ...d, design: dz };

  const applyLook = (key: string) => {
    const l = LOOKS.find((x) => x.key === key); if (!l) return;
    setD((x) => ({ ...x, preset: undefined, colors: { ...l.colors }, radius: l.radius, buttons: l.buttons }));
    setDz((x) => ({ ...x, ...l.design, look: l.key }));
  };

  const choice = <T extends string>(label: string, value: T, opts: [T, string][], on: (v: T) => void) => (
    <div>
      <label className="label">{t(label)}</label>
      <div className="flex flex-wrap gap-1.5">
        {opts.map(([v, l]) => (
          <button key={v} type="button" onClick={() => on(v)} aria-pressed={value === v} className="rounded-full border px-3.5 py-1.5 text-sm font-medium"
            style={value === v ? { background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" } : { borderColor: "var(--line)" }}>{t(l)}</button>
        ))}
      </div>
    </div>
  );
  const fontPick = (label: string, value: Design["fontBody"], on: (v: Design["fontBody"]) => void) => (
    <div className="sm:col-span-2">
      <label className="label">{t(label)}</label>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {FONT_KEYS.map((k) => (
          <button key={k} type="button" onClick={() => on(k)} aria-pressed={value === k} className="rounded-xl border px-3 py-2 text-left"
            style={{ borderColor: value === k ? "var(--primary)" : "var(--line)", boxShadow: value === k ? "0 0 0 2px var(--primary)" : undefined }}>
            <span className="block text-lg leading-tight" style={{ fontFamily: FONT_STACKS[k].css }}>Aa Bacaan</span>
            <span className="block text-[11px]" style={{ color: "var(--muted)" }}>{t(FONT_STACKS[k].label)}</span>
          </button>
        ))}
      </div>
    </div>
  );
  const links = (label: string, list: Link[], on: (l: Link[]) => void, max: number) => (
    <div className="space-y-2">
      <label className="label">{t(label)}</label>
      {list.map((l, i) => (
        <div key={i} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
          <input className="input" value={l.label} maxLength={28} placeholder={t("Teks")} onChange={(e) => on(list.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
          <input className="input font-mono" value={l.href} placeholder="/halaman/tentang atau https://…" onChange={(e) => on(list.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} />
          <button type="button" className="btn-danger !px-3 !py-1 text-xs" onClick={() => on(list.filter((_, j) => j !== i))} aria-label={t("Hapus")}>✕</button>
        </div>
      ))}
      {list.length < max && <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => on([...list, { label: "", href: "" }])}>+ {t("Tambah tautan")}</button>}
    </div>
  );

  const previewVars = { ...themeStyle(merged), borderColor: "var(--line)", background: "var(--bg)", fontFamily: "var(--font-body)", color: "#2b2620" } as React.CSSProperties;
  const heroDark = dz.heroLayout !== "plain";
  const onBar = dz.header === "bar";

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <input type="hidden" name="json" value={JSON.stringify({ ...d, design: dz, siteUrl: site })} />
      <div className="space-y-5">
        <Section title={t("Template tampilan")} hint={t("Mulai dari satu karakter, lalu ubah apa saja di bawah. Memilih template mengganti warna, huruf, dan tata letak sekaligus.")}>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {LOOKS.map((l) => (
              <button key={l.key} type="button" onClick={() => applyLook(l.key)} aria-pressed={dz.look === l.key} className="rounded-xl border p-3 text-left"
                style={{ borderColor: dz.look === l.key ? "var(--primary)" : "var(--line)", boxShadow: dz.look === l.key ? "0 0 0 2px var(--primary)" : undefined }}>
                <span className="mb-2 flex h-6 overflow-hidden" style={{ borderRadius: l.radius === "sharp" ? 2 : 8 }}>
                  {[l.colors.primary, l.colors.primaryDark, l.colors.accent, l.colors.bg].map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
                </span>
                <span className="block font-semibold leading-tight" style={{ fontFamily: FONT_STACKS[l.design.fontHeading ?? "serif"].css }}>{t(l.label)}</span>
                <span className="mt-0.5 block text-xs" style={{ color: "var(--muted)" }}>{t(l.desc)}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title={t("Identitas")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">{t("Nama tampil")}</label><input value={d.name ?? ""} onChange={(e) => set({ name: e.target.value })} className="input" /></div>
            <div><label className="label">{t("Tagline (opsional)")}</label><input value={d.tagline ?? ""} onChange={(e) => set({ tagline: e.target.value })} className="input" placeholder={t("mis. Taman baca warga")} /></div>
            <div><label className="label">{t("URL Logo (opsional)")}</label><div className="flex gap-2"><input value={d.logoUrl ?? ""} onChange={(e) => set({ logoUrl: e.target.value })} className="input" placeholder="https://…/logo.png" /><PhotoUpload onDone={(url) => set({ logoUrl: url })} /></div><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t("Dipakai di header, dan sebagai ikon tab bila ikon khusus tidak diisi.")}</p></div>
            <div><label className="label">{t("URL ikon tab / favicon (opsional)")}</label><div className="flex gap-2"><input value={dz.faviconUrl ?? ""} onChange={(e) => des({ faviconUrl: e.target.value })} className="input" placeholder="https://…/favicon.png" /><PhotoUpload onDone={(url) => des({ faviconUrl: url })} /></div></div>
            {choice("Bentuk logo", dz.logoShape, [["square", "Persegi"], ["round", "Bulat"], ["wide", "Lebar"]], (v) => des({ logoShape: v }))}
            <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={dz.showName} onChange={(e) => des({ showName: e.target.checked })} /> {t("Tampilkan nama di header (matikan bila logo sudah memuat nama)")}</label>
          </div>
        </Section>

        <Section title={t("Warna")} hint={t("Pilih gaya dasar, lalu sesuaikan warnanya bila perlu.")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRESET_KEYS.map((k) => (
              <button key={k} type="button" onClick={() => pick(k)} className="flex items-center gap-3 rounded-xl border p-2.5 text-left text-sm font-medium"
                style={{ borderColor: d.preset === k ? "var(--primary)" : "var(--line)", boxShadow: d.preset === k ? "0 0 0 2px var(--primary)" : undefined }}>
                <span className="flex h-8 w-14 shrink-0 overflow-hidden rounded-md">
                  <span className="flex-1" style={{ background: PRESETS[k].colors.primary }} /><span className="flex-1" style={{ background: PRESETS[k].colors.primaryDark }} /><span className="flex-1" style={{ background: PRESETS[k].colors.accent }} />
                </span>
                {t(PRESETS[k].label)}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {COLOR_FIELDS.map(([k, label]) => (
              <div key={k}>
                <label className="label">{t(label)}</label>
                <div className="flex items-center gap-2 rounded-xl border px-2 py-1.5" style={{ borderColor: "var(--line)" }}>
                  <input type="color" value={hex6(d.colors?.[k], "#000000")} onChange={(e) => set({ colors: { ...d.colors, [k]: e.target.value } })} className="h-8 w-10 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0" aria-label={t(label)} />
                  <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>{d.colors?.[k]}</span>
                </div>
              </div>
            ))}
          </div>
          {res.notes.length > 0 && (
            <p className="flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--accent) 14%, transparent)" }}>
              <Icon name="check" size={16} className="mt-0.5 shrink-0" />
              {t("Agar teks tetap mudah dibaca, warna yang terlalu terang otomatis digelapkan sedikit saat ditampilkan di situs.")}
            </p>
          )}
        </Section>

        <Section title={t("Huruf & ukuran")} hint={t("Memakai huruf bawaan perangkat pembaca (tanpa unduhan), jadi tampilannya sedikit berbeda antar perangkat.")}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fontPick("Huruf isi", dz.fontBody, (v) => des({ fontBody: v }))}
            {fontPick("Huruf judul", dz.fontHeading, (v) => des({ fontHeading: v }))}
            {choice("Ukuran teks", dz.scale, [["sm", "Kecil"], ["md", "Sedang"], ["lg", "Besar"]], (v) => des({ scale: v }))}
            {choice("Sudut kartu", d.radius ?? "soft", [["sharp", "Tegas"], ["soft", "Lembut"], ["round", "Bulat"]], (v) => set({ radius: v }))}
            {choice("Bentuk tombol", d.buttons ?? "pill", [["pill", "Pil"], ["rounded", "Membulat"], ["square", "Kotak"]], (v) => set({ buttons: v }))}
          </div>
        </Section>

        <Section title={t("Tata letak")} hint={t("Atur susunan halaman: header, bagian atas beranda, kerapatan, dan gaya kartu.")}>
          <div className="grid gap-4 sm:grid-cols-2">
            {choice("Gaya header", dz.header, [["classic", "Klasik"], ["centered", "Di tengah"], ["bar", "Bilah berwarna"]], (v) => des({ header: v }))}
            {choice("Bagian atas beranda", dz.heroLayout, [["split", "Dua kolom"], ["centered", "Di tengah"], ["compact", "Ringkas"], ["plain", "Polos"], ["photo", "Foto carousel"]], (v) => des({ heroLayout: v }))}
            {choice("Kotak pencarian", dz.search, [["plain", "Polos"], ["card", "Kartu katalog"]], (v) => des({ search: v }))}
            {choice("Pola latar bagian atas", dz.heroPattern, [["dots", "Titik"], ["lines", "Garis"], ["grain", "Tekstur"], ["none", "Tanpa"]], (v) => des({ heroPattern: v }))}
            {choice("Lebar halaman", dz.width, [["narrow", "Sempit"], ["normal", "Sedang"], ["wide", "Lebar"]], (v) => des({ width: v }))}
            {choice("Kerapatan", dz.density, [["compact", "Padat"], ["normal", "Normal"], ["airy", "Lega"]], (v) => des({ density: v }))}
            {choice("Gaya kartu", dz.cards, [["shadow", "Bayangan"], ["flat", "Datar"], ["outline", "Garis tepi"]], (v) => des({ cards: v }))}
            {choice("Menu layanan", dz.tiles, [["cards", "Kartu"], ["rows", "Baris"], ["plain", "Teks"], ["drawers", "Laci katalog"]], (v) => des({ tiles: v }))}
            {choice("Koleksi baru", dz.shelf ? "shelf" : "grid", [["grid", "Grid sampul"], ["shelf", "Rak buku"]], (v) => des({ shelf: v === "shelf" }))}
            {choice("Statistik", dz.stats, [["bar", "Bilah angka"], ["slip", "Slip tanggal"]], (v) => des({ stats: v }))}
            {choice("Judul bagian", dz.headings, [["eyebrow", "Dengan label"], ["plain", "Polos"], ["bar", "Garis aksen"], ["label", "Label laci"]], (v) => des({ headings: v }))}
            {choice("Rata judul bagian", dz.headAlign, [["left", "Kiri"], ["center", "Tengah"]], (v) => des({ headAlign: v }))}
          </div>
        </Section>

        <Section title={t("Navigasi")} hint={t("Sembunyikan menu yang tak dipakai, ganti namanya, atau tambah tautan sendiri. Halaman buatan ada di Kelola → Halaman.")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {NAV_KEYS.map((k) => (
              <div key={k} className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: "var(--line)", opacity: dz.nav.hide.includes(k) ? 0.55 : 1 }}>
                <input type="checkbox" disabled={k === "home"} checked={!dz.nav.hide.includes(k)} aria-label={t(NAV_LABEL[k])}
                  onChange={(e) => des({ nav: { ...dz.nav, hide: e.target.checked ? dz.nav.hide.filter((x) => x !== k) : [...dz.nav.hide, k] } })} />
                <input className="input !py-1.5" value={dz.nav.labels[k] ?? ""} maxLength={24} placeholder={t(NAV_LABEL[k])}
                  onChange={(e) => des({ nav: { ...dz.nav, labels: { ...dz.nav.labels, [k]: e.target.value } } })} aria-label={`${t(NAV_LABEL[k])} — ${t("nama tampil")}`} />
              </div>
            ))}
          </div>
          {links("Tautan tambahan di menu (maks. 4)", dz.nav.links, (l) => des({ nav: { ...dz.nav, links: l } }), 4)}
        </Section>

        <Section title={t("Footer & pengumuman")}>
          <div className="grid gap-4 sm:grid-cols-2">
            {choice("Gaya footer", dz.footer, [["dark", "Gelap"], ["light", "Terang"], ["minimal", "Ringkas"]], (v) => des({ footer: v }))}
            <div><label className="label">{t("Teks footer (kosong = tagline)")}</label><input className="input" maxLength={240} value={dz.footerText ?? ""} onChange={(e) => des({ footerText: e.target.value })} /></div>
            <div><label className="label">{t("Ruang untuk halaman Check-in (satu per baris, maks. 8)")}</label><textarea className="input" rows={3} maxLength={300} placeholder={"Ruang Baca\nPojok Anak\nKomputer"} value={dz.rooms.join("\n")} onChange={(e) => des({ rooms: e.target.value.split("\n").slice(0, 8) })} /></div>
          </div>
          {links("Tautan footer (maks. 6)", dz.footerLinks, (l) => des({ footerLinks: l }), 6)}
          <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--line)" }}>
            <label className="label">{t("Bilah pengumuman di paling atas (kosongkan untuk menyembunyikan)")}</label>
            <input className="input" maxLength={160} value={dz.announce?.text ?? ""} placeholder={t("mis. Libur Lebaran: perpustakaan tutup 8–15 April")}
              onChange={(e) => setDz((x) => ({ ...x, announce: { href: x.announce?.href, tone: x.announce?.tone ?? "accent", text: e.target.value } }))} />
            {dz.announce?.text && (
              <div className="grid gap-3 sm:grid-cols-2">
                <input className="input font-mono" value={dz.announce.href ?? ""} placeholder="https://… atau /halaman/info (opsional)" onChange={(e) => setDz((x) => ({ ...x, announce: { ...x.announce!, href: e.target.value } }))} />
                {choice("Warna", dz.announce.tone, [["accent", "Aksen"], ["primary", "Tema"], ["dark", "Gelap"], ["light", "Terang"]], (v) => setDz((x) => ({ ...x, announce: { ...x.announce!, tone: v } })))}
              </div>
            )}
          </div>
        </Section>

        <Section title={t("Alamat situs")}>
          <input value={site} onChange={(e) => setSite(e.target.value)} className="input font-mono" placeholder={`/${slug || "nama-perpus"}`} />
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            {t("Kosongkan untuk memakai alamat bawaan: path /{slug} di domain utama. Isi dengan domain sendiri (mis. https://perpus.contoh.id) bila situs ini dipasang di hosting sendiri. Dipakai untuk tautan di direktori situs utama.", { slug: slug || "nama-perpus" })}
          </p>
        </Section>

        {state.error && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{state.error}</p>}
        {state.message && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--success) 12%, transparent)", color: "var(--success)" }}>{state.message}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={pending} className="btn-primary">{pending ? t("Menyimpan…") : t("Simpan tampilan")}</button>
          <button type="button" className="btn-secondary" onClick={() => { setD({ ...d, preset: "hutan" as PresetKey, colors: { ...PRESETS.hutan.colors }, radius: "soft", buttons: "pill" }); setDz(cleanDesign({})); }}>{t("Kembalikan ke bawaan")}</button>
        </div>
      </div>

      {/* pratinjau langsung — memakai variabel CSS & atribut desain yang sama dengan situs asli */}
      <aside className="lg:sticky lg:top-4 lg:self-start">
        <p className="mb-2 text-sm font-semibold">{t("Pratinjau")}</p>
        <div className="overflow-hidden rounded-2xl border" {...designAttrs(dz)} style={previewVars}>
          {dz.announce?.text && <div className="announce !text-[11px]" style={{ background: dz.announce.tone === "dark" ? "#1c1712" : dz.announce.tone === "primary" ? "var(--primary)" : dz.announce.tone === "light" ? "color-mix(in srgb, var(--accent) 16%, var(--surface))" : "var(--accent)", color: dz.announce.tone === "light" ? "#2b2620" : dz.announce.tone === "dark" ? "#f5e9dc" : "#fff" }}>{dz.announce.text}</div>}
          <div className={`flex items-center gap-2 border-b px-3 py-2 ${dz.header === "centered" ? "flex-col" : ""}`} style={{ background: onBar ? "var(--primary-dark)" : "var(--surface)", borderColor: "rgba(43,38,32,.14)", color: onBar ? "#fff" : undefined }}>
            <span className="brand-logo flex h-7 w-7 items-center justify-center rounded-lg text-white" style={{ background: onBar ? "rgba(255,255,255,.18)" : "var(--primary)" }}><Icon name="book" size={15} /></span>
            {dz.showName && <span className="truncate text-sm font-bold" style={{ fontFamily: "var(--font-display)" }}>{d.name || t("Nama Perpustakaan")}</span>}
            <span className={`flex gap-2 text-[10px] ${dz.header === "centered" ? "" : "ml-auto"}`} style={{ opacity: 0.75 }}>{["Beranda", "Katalog", "Akun"].filter((_, i) => !(i === 1 && dz.nav.hide.includes("catalog"))).map((x) => <span key={x}>{x}</span>)}</span>
          </div>
          <div className={`${heroDark ? "px-4 text-white" : "border-b px-4"} ${dz.heroLayout === "centered" ? "text-center" : ""} ${dz.heroLayout === "compact" ? "py-3" : "py-5"}`}
            style={heroDark ? { background: "linear-gradient(160deg, var(--primary-dark), color-mix(in srgb, var(--primary-dark) 80%, #000))" } : { borderColor: "rgba(43,38,32,.14)" }}>
            <p className="text-[10px] font-semibold uppercase tracking-[.14em]" style={{ opacity: 0.7 }}>{t("Perpustakaan komunitas")}</p>
            <p className="mt-1 font-bold leading-tight" style={{ fontFamily: "var(--font-display)", fontSize: dz.heroLayout === "compact" ? "1rem" : "1.25rem" }}>{t("Temukan bacaan berikutnya")}</p>
            <div className={`mt-3 flex items-center gap-1 p-1 pl-3 text-xs ${dz.heroLayout === "centered" ? "mx-auto" : ""}`} style={{ background: "#fff", border: heroDark ? undefined : "1px solid rgba(43,38,32,.14)", borderRadius: "var(--btn-radius)", color: "#2b2620" }}>
              <span className="flex-1 text-left opacity-50">{t("Cari judul…")}</span>
              <span className="px-3 py-1.5 font-bold text-white" style={{ background: "var(--accent)", borderRadius: "var(--btn-radius)" }}>{t("Cari")}</span>
            </div>
          </div>
          <div className="px-3 pt-3"><p className="sec-head text-xs"><span className="eyebrow !text-[9px]">{t("Layanan")}</span><span className="section-title !text-base block">{t("Apa yang ingin kamu lakukan?")}</span></p></div>
          <div className={`${dz.tiles === "cards" ? "grid grid-cols-2 gap-2" : "space-y-1.5"} p-3`}>
            {[t("Cari katalog"), t("Usulkan buku")].map((x) => (
              dz.tiles === "cards"
                ? <div key={x} className="tile !p-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name="search" size={16} /></span><p className="mt-2 text-sm font-bold" style={{ fontFamily: "var(--font-display)" }}>{x}</p></div>
                : dz.tiles === "rows"
                  ? <div key={x} className="svc-row !py-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name="search" size={14} /></span><span className="text-sm font-bold" style={{ fontFamily: "var(--font-display)" }}>{x}</span></div>
                  : <div key={x} className="svc-plain !py-2"><span className="svc-title text-sm font-bold" style={{ fontFamily: "var(--font-display)" }}>{x}</span><Icon name="arrow" size={14} /></div>
            ))}
          </div>
          <div className="flex gap-2 px-3 pb-3">
            <span className="px-4 py-2 text-xs font-semibold text-white" style={{ background: "var(--primary)", borderRadius: "var(--btn-radius)" }}>{t("Tombol utama")}</span>
            <span className="border px-4 py-2 text-xs font-semibold" style={{ color: "var(--primary)", borderColor: "rgba(43,38,32,.14)", borderRadius: "var(--btn-radius)" }}>{t("Tombol kedua")}</span>
          </div>
          <div className="px-3 py-2 text-[10px]" style={dz.footer === "light" ? { background: "var(--surface)", borderTop: "1px solid rgba(43,38,32,.14)", color: "#6a5c4c" } : { background: "var(--primary-dark)", color: "rgba(255,255,255,.75)" }}>{d.name || t("Nama Perpustakaan")} · Powered by API</div>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>{t("Badge “Powered by API” di footer selalu tampil dan tidak ikut diubah.")}</p>
      </aside>
    </form>
  );
}
