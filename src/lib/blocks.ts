import { safeUrl } from "./carousel";

// Blok konten bebas: perpus menyusun bagian beranda dan halaman sendiri (Tentang, Aturan, Layanan, dll.)
// dari blok-blok ini. Semuanya teks biasa + tautan yang divalidasi — tanpa HTML/skrip dari pengguna.

export const BLOCK_TYPES = ["text", "imageText", "links", "gallery", "faq", "video", "quote", "banner"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];
export type BlockItem = { a?: string; b?: string; c?: string };
export type Block = {
  id: string; type: BlockType; show: boolean;
  title?: string; body?: string; image?: string; url?: string; who?: string;
  side?: "left" | "right"; align?: "left" | "center"; tone?: "primary" | "accent" | "dark";
  ctaLabel?: string; ctaHref?: string; items?: BlockItem[];
};
export type Page = { slug: string; title: string; desc?: string; blocks: Block[]; nav: boolean; footer: boolean };

export const BLOCK_LABEL: Record<BlockType, string> = {
  text: "Teks", imageText: "Gambar + teks", links: "Daftar tautan", gallery: "Galeri foto", faq: "Tanya-jawab (FAQ)", video: "Video (YouTube/Vimeo)", quote: "Kutipan", banner: "Banner ajakan",
};
// Kolom item per jenis (a/b/c) → dipakai editor & renderer
export const ITEM_FIELDS: Partial<Record<BlockType, { a: string; b?: string; c?: string; max: number }>> = {
  links: { a: "Teks tautan", b: "Alamat (https://… atau /katalog)", c: "Keterangan singkat", max: 12 },
  gallery: { a: "URL foto", b: "Keterangan", max: 12 },
  faq: { a: "Pertanyaan", b: "Jawaban", max: 12 },
};

const txt = (v: unknown, n: number) => { const s = String(v ?? "").replace(/[ \t]+/g, " ").trim().slice(0, n); return s || undefined; };
const multi = (v: unknown, n: number) => { const s = String(v ?? "").replace(/\r/g, "").split("\n").map((l) => l.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, n); return s || undefined; };

/** Ubah URL YouTube/Vimeo biasa menjadi URL embed aman (youtube-nocookie / player.vimeo). Selain itu ditolak. */
export function embedUrl(v: unknown): string | undefined {
  const s = String(v ?? "").trim();
  let m = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{6,20})/i.exec(s)
    || /^https?:\/\/youtu\.be\/([\w-]{6,20})/i.exec(s)
    || /^https?:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/(?:embed|shorts)\/([\w-]{6,20})/i.exec(s);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  m = /^https?:\/\/(?:www\.)?vimeo\.com\/(?:video\/)?(\d{5,12})/i.exec(s) || /^https?:\/\/player\.vimeo\.com\/video\/(\d{5,12})/i.exec(s);
  return m ? `https://player.vimeo.com/video/${m[1]}` : undefined;
}

const newId = () => "b" + Math.random().toString(36).slice(2, 8);
export function emptyBlock(type: BlockType): Block {
  const b: Block = { id: newId(), type, show: true };
  if (type === "links" || type === "gallery" || type === "faq") b.items = [{}];
  if (type === "text") b.align = "left";
  if (type === "imageText") b.side = "right";
  if (type === "banner") b.tone = "primary";
  return b;
}

export function cleanBlocks(raw: unknown, max = 12): Block[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Block[] = [];
  for (const r0 of raw as unknown[]) {
    const r = (r0 && typeof r0 === "object" ? r0 : {}) as Record<string, unknown>;
    const type = String(r.type) as BlockType;
    if (!(BLOCK_TYPES as readonly string[]).includes(type)) continue;
    let id = String(r.id ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 16) || newId();
    while (seen.has(id)) id = newId();
    seen.add(id);
    const b: Block = { id, type, show: r.show !== false, title: txt(r.title, 100) };
    if (type === "text") { b.body = multi(r.body, 4000); b.align = r.align === "center" ? "center" : "left"; if (!b.body && !b.title) continue; }
    if (type === "imageText") {
      b.body = multi(r.body, 2000); b.image = safeUrl(r.image); b.side = r.side === "left" ? "left" : "right";
      b.ctaLabel = txt(r.ctaLabel, 40); b.ctaHref = safeUrl(r.ctaHref); if (!b.body && !b.title && !b.image) continue;
    }
    if (type === "quote") { b.body = multi(r.body, 400); b.who = txt(r.who, 80); if (!b.body) continue; }
    if (type === "banner") {
      b.body = multi(r.body, 240); b.ctaLabel = txt(r.ctaLabel, 40); b.ctaHref = safeUrl(r.ctaHref);
      b.tone = (["primary", "accent", "dark"] as const).includes(r.tone as "primary") ? (r.tone as Block["tone"]) : "primary"; if (!b.title) continue;
    }
    if (type === "video") { b.url = embedUrl(r.url); if (!b.url) continue; }
    const f = ITEM_FIELDS[type];
    if (f) {
      const items = Array.isArray(r.items) ? (r.items as Record<string, unknown>[]) : [];
      b.items = items.slice(0, f.max).map((it) => {
        if (type === "links") return { a: txt(it?.a, 40), b: safeUrl(it?.b), c: txt(it?.c, 120) };
        if (type === "gallery") return { a: safeUrl(it?.a), b: txt(it?.b, 100) };
        return { a: txt(it?.a, 160), b: multi(it?.b, 1200) };
      }).filter((it) => (type === "links" ? it.a && it.b : type === "gallery" ? it.a : it.a && it.b));
      if (!b.items.length) continue;
    }
    out.push(b);
    if (out.length >= max) break;
  }
  return out;
}

const RESERVED = new Set(["katalog", "rak", "buku", "akun", "kelola", "kiosk", "kunjungan", "checkin", "foto", "usulkan", "halaman", "api", "images", "covers", "_next"]);
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

export function cleanPages(raw: unknown, max = 8): Page[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Page[] = [];
  for (const r0 of raw as unknown[]) {
    const r = (r0 && typeof r0 === "object" ? r0 : {}) as Record<string, unknown>;
    const title = txt(r.title, 80); if (!title) continue;
    let slug = slugify(String(r.slug || title)) || "halaman";
    if (RESERVED.has(slug)) slug = `${slug}-info`;
    const base = slug; let i = 2;
    while (seen.has(slug)) slug = `${base}-${i++}`;
    seen.add(slug);
    out.push({ slug, title, desc: txt(r.desc, 200), blocks: cleanBlocks(r.blocks, 20), nav: r.nav !== false, footer: r.footer !== false });
    if (out.length >= max) break;
  }
  return out;
}
