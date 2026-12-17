import { safeUrl } from "./carousel";
import type { ThemeConfig } from "./types";

// "Desain" = pilihan struktur & gaya di luar warna: huruf, ukuran, kerapatan, tata letak header/hero/footer,
// gaya kartu, navigasi, pengumuman. Semua pilihan bersifat terbatas (daftar tertutup) dan dibersihkan di server,
// jadi tiap perpus bisa tampil sangat berbeda tanpa merusak keterbacaan atau keamanan.

export const FONT_KEYS = ["sans", "serif", "humanist", "geometric", "slab", "rounded", "editorial", "mono"] as const;
export type FontKey = (typeof FONT_KEYS)[number];
// Hanya huruf bawaan sistem — tanpa unduhan font eksternal (cepat, privat, tetap jalan offline).
export const FONT_STACKS: Record<FontKey, { label: string; css: string }> = {
  sans: { label: "Modern", css: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  serif: { label: "Klasik", css: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif' },
  humanist: { label: "Humanis", css: 'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", source-sans-pro, sans-serif' },
  geometric: { label: "Geometris", css: 'Avenir, "Avenir Next LT Pro", Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif' },
  slab: { label: "Slab", css: 'Rockwell, "Rockwell Nova", "Roboto Slab", "DejaVu Serif", "Sitka Small", serif' },
  rounded: { label: "Membulat", css: 'ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Comfortaa, Manjari, "Arial Rounded MT", Calibri, source-sans-pro, sans-serif' },
  editorial: { label: "Editorial", css: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, serif' },
  mono: { label: "Mesin tik", css: 'ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas, "DejaVu Sans Mono", monospace' },
};

export const NAV_KEYS = ["home", "catalog", "shelves", "suggest", "guest", "account"] as const;
export type NavKey = (typeof NAV_KEYS)[number];
export type Link = { label: string; href: string };

export type Design = {
  fontBody: FontKey;
  fontHeading: FontKey;
  scale: "sm" | "md" | "lg";
  density: "compact" | "normal" | "airy";
  width: "narrow" | "normal" | "wide";
  header: "classic" | "centered" | "bar";
  logoShape: "square" | "round" | "wide";
  showName: boolean;
  heroLayout: "split" | "centered" | "compact" | "plain" | "photo";
  heroPattern: "dots" | "lines" | "grain" | "none";
  cards: "shadow" | "flat" | "outline";
  tiles: "cards" | "rows" | "plain" | "drawers";
  headings: "eyebrow" | "plain" | "bar" | "label";
  /** kotak pencarian beranda: kartu katalog berlajur atau polos */
  search: "card" | "plain";
  /** koleksi baru: deretan punggung buku di rak kayu, atau grid sampul */
  shelf: boolean;
  /** statistik: slip tanggal kembali atau bilah angka */
  stats: "slip" | "bar";
  /** daftar ruang untuk halaman check-in */
  rooms: string[];
  headAlign: "left" | "center";
  footer: "dark" | "light" | "minimal";
  footerText?: string;
  footerLinks: Link[];
  announce?: { text: string; href?: string; tone: "accent" | "primary" | "dark" | "light" };
  nav: { hide: NavKey[]; labels: Partial<Record<NavKey, string>>; links: Link[] };
  faviconUrl?: string;
  look?: string;
};

const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => ((list as readonly string[]).includes(String(v)) ? (v as T) : d);
const short = (v: unknown, n: number) => { const s = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n); return s || undefined; };

export function cleanLinks(raw: unknown, max: number): Link[] {
  if (!Array.isArray(raw)) return [];
  const out: Link[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const label = short(r?.label, 28); const href = safeUrl(r?.href);
    if (label && href) out.push({ label, href });
    if (out.length >= max) break;
  }
  return out;
}

export function cleanDesign(theme: Pick<ThemeConfig, "font" | "headingFont" | "design">): Design {
  const r = (theme.design && typeof theme.design === "object" ? theme.design : {}) as Record<string, unknown>;
  const a = (r.announce && typeof r.announce === "object" ? r.announce : null) as Record<string, unknown> | null;
  const announceText = short(a?.text, 160);
  const n = (r.nav && typeof r.nav === "object" ? r.nav : {}) as Record<string, unknown>;
  const labels: Partial<Record<NavKey, string>> = {};
  if (n.labels && typeof n.labels === "object") for (const k of NAV_KEYS) { const l = short((n.labels as Record<string, unknown>)[k], 24); if (l) labels[k] = l; }
  const hide = Array.isArray(n.hide) ? (n.hide as unknown[]).map(String).filter((x): x is NavKey => (NAV_KEYS as readonly string[]).includes(x) && x !== "home") : [];
  return {
    fontBody: pick(r.fontBody, FONT_KEYS, theme.font === "serif" ? "serif" : "sans"),
    fontHeading: pick(r.fontHeading, FONT_KEYS, theme.headingFont === "sans" ? "sans" : "serif"),
    scale: pick(r.scale, ["sm", "md", "lg"], "md"),
    density: pick(r.density, ["compact", "normal", "airy"], "normal"),
    width: pick(r.width, ["narrow", "normal", "wide"], "normal"),
    header: pick(r.header, ["classic", "centered", "bar"], "classic"),
    logoShape: pick(r.logoShape, ["square", "round", "wide"], "square"),
    showName: r.showName !== false,
    heroLayout: pick(r.heroLayout, ["split", "centered", "compact", "plain", "photo"], "split"),
    heroPattern: pick(r.heroPattern, ["dots", "lines", "grain", "none"], "dots"),
    cards: pick(r.cards, ["shadow", "flat", "outline"], "shadow"),
    tiles: pick(r.tiles, ["cards", "rows", "plain", "drawers"], "cards"),
    headings: pick(r.headings, ["eyebrow", "plain", "bar", "label"], "eyebrow"),
    search: pick(r.search, ["card", "plain"], "plain"),
    shelf: r.shelf === true,
    stats: pick(r.stats, ["slip", "bar"], "bar"),
    rooms: (Array.isArray(r.rooms) ? r.rooms : []).map((x) => short(x, 30)).filter((x): x is string => !!x).slice(0, 8),
    headAlign: pick(r.headAlign, ["left", "center"], "left"),
    footer: pick(r.footer, ["dark", "light", "minimal"], "dark"),
    footerText: short(r.footerText, 240),
    footerLinks: cleanLinks(r.footerLinks, 6),
    announce: announceText ? { text: announceText, href: safeUrl(a?.href), tone: pick(a?.tone, ["accent", "primary", "dark", "light"], "accent") } : undefined,
    nav: { hide, labels, links: cleanLinks(n.links, 4) },
    faviconUrl: safeUrl(r.faviconUrl),
    look: short(r.look, 24),
  };
}

/** Atribut data-* untuk <html>: CSS di globals.css memakainya untuk mengganti gaya tanpa mengubah komponen. */
export function designAttrs(d: Design): Record<string, string> {
  return {
    "data-header": d.header, "data-cards": d.cards, "data-pattern": d.heroPattern, "data-tiles": d.tiles,
    "data-heads": d.headings, "data-search": d.search, "data-stats": d.stats, "data-shelf": d.shelf ? "1" : "0", "data-headalign": d.headAlign, "data-footer": d.footer, "data-hero": d.heroLayout, "data-logo": d.logoShape,
  };
}

export const DENSITY_GAP = { compact: "3.25rem", normal: "5rem", airy: "7rem" } as const;
export const WIDTH_MAX = { narrow: "64rem", normal: "72rem", wide: "84rem" } as const;
export const SCALE_SIZE = { sm: "15px", md: "16px", lg: "17.5px" } as const;

// ---------- Template tampilan siap pakai: titik awal yang berbeda karakter ----------
export type LookTemplate = {
  key: string; label: string; desc: string;
  colors: { primary: string; primaryDark: string; accent: string; bg: string; surface: string };
  radius: "sharp" | "soft" | "round"; buttons: "pill" | "rounded" | "square";
  design: Partial<Design>;
};

export const LOOKS: LookTemplate[] = [
  {
    key: "ruangbaca", label: "Ruang Baca", desc: "Ruang baca klasik: kotak cari berupa kartu katalog, layanan seperti laci lemari katalog, koleksi di rak kayu. Marun & krem kertas.",
    colors: { primary: "#6e1f2b", primaryDark: "#4a121c", accent: "#b8892b", bg: "#f4ecd8", surface: "#fdf8ea" },
    radius: "sharp", buttons: "square",
    design: { fontBody: "editorial", fontHeading: "editorial", header: "bar", heroLayout: "photo", heroPattern: "none", cards: "outline", tiles: "drawers", headings: "label", headAlign: "left", footer: "dark", density: "normal", width: "normal", scale: "md", search: "card", shelf: true, stats: "slip", logoShape: "round" },
  },
  {
    key: "kota", label: "Perpustakaan Kota", desc: "Modern dan lapang untuk perpustakaan umum: foto besar di depan, grid sampul, menu berbaris rapi. Biru & jingga.",
    colors: { primary: "#1d4ed8", primaryDark: "#15338f", accent: "#ea580c", bg: "#f8fafc", surface: "#ffffff" },
    radius: "soft", buttons: "rounded",
    design: { fontBody: "sans", fontHeading: "geometric", header: "classic", heroLayout: "photo", heroPattern: "none", cards: "flat", tiles: "rows", headings: "plain", headAlign: "left", footer: "minimal", density: "airy", width: "wide", scale: "md", search: "plain", shelf: false, stats: "bar" },
  },
  {
    key: "akademik", label: "Akademik", desc: "Padat dan tertata untuk perpustakaan sekolah/kampus: header berwarna, pencarian di depan, label subjek ala DDC. Biru tua & emas.",
    colors: { primary: "#1f3a5f", primaryDark: "#122542", accent: "#b8860b", bg: "#f3f5f8", surface: "#ffffff" },
    radius: "sharp", buttons: "square",
    design: { fontBody: "humanist", fontHeading: "slab", header: "bar", heroLayout: "compact", heroPattern: "lines", cards: "outline", tiles: "rows", headings: "bar", headAlign: "left", footer: "dark", density: "compact", width: "wide", scale: "sm", search: "plain", shelf: false, stats: "bar" },
  },
  {
    key: "tamanbaca", label: "Taman Baca", desc: "Ceria dan ramah anak untuk taman baca/komunitas: huruf membulat, sudut bulat, ruang lega, foto kegiatan. Hijau & jingga.",
    colors: { primary: "#2f7d32", primaryDark: "#1b5320", accent: "#e07b18", bg: "#f6faf0", surface: "#ffffff" },
    radius: "round", buttons: "pill",
    design: { fontBody: "rounded", fontHeading: "rounded", header: "centered", heroLayout: "photo", heroPattern: "dots", cards: "shadow", tiles: "cards", headings: "eyebrow", headAlign: "center", footer: "dark", density: "airy", width: "normal", scale: "lg", search: "plain", shelf: true, stats: "bar", logoShape: "round" },
  },
  {
    key: "majalah", label: "Editorial", desc: "Tegas ala majalah untuk perpustakaan seni/budaya: judul besar, tanpa hiasan, sudut kotak, hitam & merah bata.",
    colors: { primary: "#26272c", primaryDark: "#0f1013", accent: "#c8402a", bg: "#f7f6f2", surface: "#ffffff" },
    radius: "sharp", buttons: "square",
    design: { fontBody: "sans", fontHeading: "editorial", header: "bar", heroLayout: "split", heroPattern: "none", cards: "flat", tiles: "plain", headings: "plain", headAlign: "left", footer: "light", density: "airy", width: "normal", scale: "md", search: "plain", shelf: false, stats: "bar" },
  },
];

/**
 * Tema awal saat perpus baru memasang sistem: bila admin belum menyimpan tampilan apa pun (theme.design kosong),
 * pakai template dari env DEFAULT_LOOK (mis. "ruangbaca"). Begitu admin menyimpan Tampilan, pilihannya yang berlaku.
 */
export function withDefaultLook<T extends ThemeConfig>(theme: T): T {
  const key = process.env.DEFAULT_LOOK;
  if (!key || theme.design) return theme;
  const l = LOOKS.find((x) => x.key === key);
  if (!l) return theme;
  return { ...theme, colors: { ...l.colors, ...(theme.colors ?? {}) }, radius: theme.radius ?? l.radius, buttons: theme.buttons ?? l.buttons, design: { ...l.design, look: l.key } } as T;
}
