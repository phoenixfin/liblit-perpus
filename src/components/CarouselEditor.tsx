"use client";

import { useActionState, useState, useTransition } from "react";
import { HeroCarousel, type ResolvedSlide } from "./HeroCarousel";
import { useT } from "./I18n";
import { TONES, type CarouselConfig, type Slide, type SlideTone } from "@/lib/carousel";
import { saveCarouselAction, searchBooksAction, type State } from "@/app/kelola/actions";

type Pick = { id: string; title: string; authors: string; coverUrl: string | null };
const LINKS: [string, string][] = [["/katalog", "Katalog"], ["/katalog?sort=newest", "Koleksi baru"], ["/katalog?sort=popular", "Terpopuler"], ["/rak", "Rak Pilihan"], ["/usulkan", "Usulkan buku"], ["/kunjungan", "Buku Tamu"], ["/akun", "Akun anggota"]];

const blank = (): Slide => ({ id: "s" + Math.random().toString(36).slice(2, 9), title: "", tone: "primary", align: "left" });

export function CarouselEditor({ initial, picks }: { initial: CarouselConfig; picks: Record<string, Pick> }) {
  const t = useT();
  const [cfg, setCfg] = useState<CarouselConfig>(initial);
  const [books, setBooks] = useState<Record<string, Pick>>(picks);
  const [state, formAction, pending] = useActionState<State, FormData>(saveCarouselAction, {});
  const upd = (i: number, p: Partial<Slide>) => setCfg((c) => ({ ...c, slides: c.slides.map((s, j) => (j === i ? { ...s, ...p } : s)) }));
  const move = (i: number, d: number) => setCfg((c) => { const a = [...c.slides]; const j = i + d; if (j < 0 || j >= a.length) return c; [a[i], a[j]] = [a[j], a[i]]; return { ...c, slides: a }; });

  const preview: ResolvedSlide[] = cfg.slides.filter((s) => s.title.trim()).map((s) => ({
    id: s.id, title: s.title, subtitle: s.subtitle, badge: s.badge, tone: s.tone, align: s.align, image: s.image,
    ctaLabel: s.ctaHref ? s.ctaLabel || t("Selengkapnya") : undefined, ctaHref: s.ctaHref,
    book: s.bookId && books[s.bookId] ? { ...books[s.bookId], available: 1 } : undefined,
  }));

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="json" value={JSON.stringify(cfg)} />

      <div className="card space-y-3">
        <p className="text-sm font-semibold">{t("Pratinjau")}</p>
        {preview.length ? (
          <HeroCarousel preview slides={preview} autoplay={cfg.autoplay} intervalSec={cfg.intervalSec} height={cfg.height}
            labels={{ prev: t("Sebelumnya"), next: t("Berikutnya"), goTo: t("Ke slide"), available: t("Tersedia — pinjam sekarang"), borrow: t("Lihat detail") }} />
        ) : (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
            {t("Belum ada slide. Tanpa slide buatan sendiri, beranda menampilkan slide otomatis (koleksi baru, terpopuler, rak pilihan).")}
          </p>
        )}
      </div>

      <div className="card grid gap-3 sm:grid-cols-4">
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} /> {t("Tampilkan carousel di beranda")}</label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={cfg.autoplay} onChange={(e) => setCfg({ ...cfg, autoplay: e.target.checked })} /> {t("Geser otomatis")}</label>
        <div><label className="label">{t("Jeda antar slide (detik)")}</label><input type="number" min={3} max={20} value={cfg.intervalSec} onChange={(e) => setCfg({ ...cfg, intervalSec: Number(e.target.value) || 6 })} className="input" /></div>
        <div><label className="label">{t("Tinggi carousel")}</label>
          <select value={cfg.height} onChange={(e) => setCfg({ ...cfg, height: e.target.value as "compact" | "tall" })} className="input"><option value="tall">{t("Besar")}</option><option value="compact">{t("Ringkas")}</option></select></div>
      </div>

      <div className="space-y-3">
        {cfg.slides.map((s, i) => (
          <details key={s.id} open={!s.title} className="card !p-0 overflow-hidden">
            <summary className="flex cursor-pointer items-center gap-3 px-4 py-3">
              <span className="h-8 w-8 shrink-0 rounded-lg" style={{ background: TONES[s.tone].css }} />
              <span className="min-w-0 flex-1 truncate font-semibold">{s.title || t("(slide baru)")}</span>
              <span className="flex shrink-0 gap-1" onClick={(e) => e.preventDefault()}>
                <button type="button" className="btn-secondary !px-2 !py-1 text-xs" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t("Naikkan")}>↑</button>
                <button type="button" className="btn-secondary !px-2 !py-1 text-xs" onClick={() => move(i, 1)} disabled={i === cfg.slides.length - 1} aria-label={t("Turunkan")}>↓</button>
                <button type="button" className="px-2 text-xs text-red-600" onClick={() => setCfg({ ...cfg, slides: cfg.slides.filter((_, j) => j !== i) })}>{t("Hapus")}</button>
              </span>
            </summary>
            <div className="grid gap-3 border-t p-4 sm:grid-cols-2" style={{ borderColor: "var(--line)" }}>
              <div className="sm:col-span-2"><label className="label">{t("Judul slide *")}</label><input value={s.title} maxLength={90} onChange={(e) => upd(i, { title: e.target.value })} className="input" /></div>
              <div className="sm:col-span-2"><label className="label">{t("Teks pendukung")}</label><input value={s.subtitle ?? ""} maxLength={220} onChange={(e) => upd(i, { subtitle: e.target.value })} className="input" /></div>
              <div><label className="label">{t("Lencana (opsional)")}</label><input value={s.badge ?? ""} maxLength={28} onChange={(e) => upd(i, { badge: e.target.value })} className="input" placeholder={t("mis. Baru")} /></div>
              <div><label className="label">{t("Rata teks")}</label>
                <select value={s.align} onChange={(e) => upd(i, { align: e.target.value as "left" | "center" })} className="input"><option value="left">{t("Kiri")}</option><option value="center">{t("Tengah")}</option></select></div>
              <div><label className="label">{t("Warna latar")}</label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(TONES) as SlideTone[]).map((k) => (
                    <button key={k} type="button" onClick={() => upd(i, { tone: k })} title={t(TONES[k].label)} aria-label={t(TONES[k].label)} className="h-9 w-9 rounded-full border-2"
                      style={{ background: TONES[k].css, borderColor: s.tone === k ? "var(--ink)" : "transparent", outline: s.tone === k ? "2px solid #fff" : "none", outlineOffset: -4 }} />
                  ))}
                </div></div>
              <div><label className="label">{t("Foto latar")}</label>
                <div className="flex gap-2"><input value={s.image ?? ""} onChange={(e) => upd(i, { image: e.target.value })} className="input" placeholder={t("URL foto, atau unggah →")} />
                  <PhotoUpload onDone={(url) => upd(i, { image: url })} /></div>
                {s.image && <img src={s.image.startsWith("/") ? (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + s.image : s.image} alt="" className="mt-2 h-20 w-full rounded-lg object-cover" />}
                <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t("JPG/PNG/WebP, maks. 3 MB. Disarankan lanskap 16:9, min. 1600 px.")}</p></div>
              <div><label className="label">{t("Tombol: teks")}</label><input value={s.ctaLabel ?? ""} maxLength={30} onChange={(e) => upd(i, { ctaLabel: e.target.value })} className="input" placeholder={t("mis. Lihat koleksi")} /></div>
              <div><label className="label">{t("Tombol: tujuan")}</label>
                <input value={s.ctaHref ?? ""} onChange={(e) => upd(i, { ctaHref: e.target.value })} list={`links-${s.id}`} className="input" placeholder="/katalog atau https://…" />
                <datalist id={`links-${s.id}`}>{LINKS.map(([h, l]) => <option key={h} value={h}>{t(l)}</option>)}</datalist></div>
              <BookPicker slide={s} book={s.bookId ? books[s.bookId] : undefined} onPick={(b) => { if (b) setBooks((x) => ({ ...x, [b.id]: b })); upd(i, { bookId: b?.id }); }} />
            </div>
          </details>
        ))}
        {cfg.slides.length < 8 && <button type="button" className="btn-secondary" onClick={() => setCfg({ ...cfg, slides: [...cfg.slides, blank()] })}>{t("+ Tambah slide")}</button>}
      </div>

      {state.error && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{state.error}</p>}
      {state.message && <p className="rounded-xl px-3.5 py-2.5 text-sm" style={{ background: "color-mix(in srgb, var(--success) 12%, transparent)", color: "var(--success)" }}>{state.message}</p>}
      <button type="submit" disabled={pending} className="btn-primary">{pending ? t("Menyimpan…") : t("Simpan carousel")}</button>
    </form>
  );
}

function BookPicker({ slide, book, onPick }: { slide: Slide; book?: Pick; onPick: (b: Pick | null) => void }) {
  const t = useT();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Pick[]>([]);
  const [busy, start] = useTransition();
  const search = () => start(async () => setRes(q.trim().length >= 2 ? await searchBooksAction(q.trim()) : []));
  return (
    <div className="sm:col-span-2 rounded-xl border p-3" style={{ borderColor: "var(--line)" }}>
      <label className="label">{t("Buku sorotan (opsional) — sampulnya tampil di sisi kanan slide")}</label>
      {slide.bookId && (
        <p className="mb-2 flex items-center justify-between rounded-lg px-3 py-2 text-sm" style={{ background: "color-mix(in srgb, var(--primary) 8%, transparent)" }}>
          <span className="truncate font-medium">{book?.title ?? slide.bookId}</span>
          <button type="button" className="text-xs text-red-600" onClick={() => onPick(null)}>{t("Lepas")}</button>
        </p>
      )}
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), search())} className="input" placeholder={t("Cari judul / pengarang…")} />
        <button type="button" onClick={search} disabled={busy} className="btn-secondary shrink-0">{busy ? "…" : t("Cari")}</button>
      </div>
      {res.length > 0 && (
        <ul className="mt-2 max-h-52 space-y-1 overflow-auto">
          {res.map((b) => (
            <li key={b.id}><button type="button" onClick={() => { onPick(b); setRes([]); setQ(""); }} className="block w-full rounded-lg border px-3 py-1.5 text-left text-sm hover:opacity-80" style={{ borderColor: "var(--line)" }}>
              <b>{b.title}</b> <span style={{ color: "var(--muted)" }}>— {b.authors}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PhotoUpload({ onDone }: { onDone: (url: string) => void }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <label className="btn-secondary shrink-0 cursor-pointer !px-3 text-xs">
      {busy ? "…" : t("Unggah")}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        setBusy(true); setErr("");
        try {
          const fd = new FormData(); fd.set("file", f);
          const r = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/api/foto", { method: "POST", body: fd });
          const j = await r.json();
          if (!r.ok) { setErr(j.error ?? "Gagal mengunggah."); alert(j.error ?? "Gagal mengunggah."); } else onDone(j.url);
        } catch { alert("Gagal mengunggah."); }
        setBusy(false);
      }} />
      {err && <span className="sr-only">{err}</span>}
    </label>
  );
}
