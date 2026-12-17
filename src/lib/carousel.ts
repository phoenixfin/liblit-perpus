// Carousel beranda yang bisa diatur admin: disimpan di theme.carousel (JSON) milik perpus.
export type SlideTone = "primary" | "accent" | "dark" | "sunset" | "ocean";
export type Slide = {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  image?: string; // URL gambar latar (opsional)
  bookId?: string; // judul sorotan: sampulnya tampil di sisi kanan
  tone: SlideTone;
  align: "left" | "center";
  ctaLabel?: string;
  ctaHref?: string;
};
export type CarouselConfig = {
  enabled: boolean;
  autoplay: boolean;
  intervalSec: number;
  height: "compact" | "tall";
  slides: Slide[];
};

export const TONES: Record<SlideTone, { label: string; css: string }> = {
  primary: { label: "Hijau tema", css: "linear-gradient(135deg, var(--primary-dark), var(--primary))" },
  accent: { label: "Aksen", css: "linear-gradient(135deg, color-mix(in srgb, var(--accent) 85%, #000), var(--accent))" },
  dark: { label: "Gelap", css: "linear-gradient(135deg, #14110d, #3a2e22)" },
  sunset: { label: "Senja", css: "linear-gradient(135deg, #7a1f3d, #d9622b)" },
  ocean: { label: "Samudra", css: "linear-gradient(135deg, #0b3a5b, #1f8a9e)" },
};

export const DEFAULT_CAROUSEL: CarouselConfig = { enabled: true, autoplay: true, intervalSec: 6, height: "tall", slides: [] };

/** Hanya izinkan tautan/gambar aman: http(s) atau path dalam situs. Menolak javascript:, data: dll. */
export function safeUrl(v: unknown): string | undefined {
  const s = String(v ?? "").trim();
  if (!s || s.length > 600) return undefined;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  return undefined;
}

const txt = (v: unknown, max: number) => {
  const s = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  return s || undefined;
};

export function cleanSlide(raw: Record<string, unknown>, i: number): Slide | null {
  const title = txt(raw.title, 90);
  if (!title) return null;
  const tone = (Object.keys(TONES) as SlideTone[]).includes(raw.tone as SlideTone) ? (raw.tone as SlideTone) : "primary";
  const bookId = /^[A-Za-z0-9_-]{8,40}$/.test(String(raw.bookId ?? "")) ? String(raw.bookId) : undefined;
  const href = safeUrl(raw.ctaHref);
  return {
    id: /^[\w-]{1,40}$/.test(String(raw.id ?? "")) ? String(raw.id) : `s${i}`,
    title, subtitle: txt(raw.subtitle, 220), badge: txt(raw.badge, 28), image: safeUrl(raw.image), bookId, tone,
    align: raw.align === "center" ? "center" : "left",
    ctaLabel: href ? txt(raw.ctaLabel, 30) : undefined, ctaHref: href,
  };
}

export function cleanCarousel(raw: unknown): CarouselConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const slides = (Array.isArray(r.slides) ? r.slides : []).slice(0, 8).map((s, i) => cleanSlide((s ?? {}) as Record<string, unknown>, i)).filter((s): s is Slide => !!s);
  const iv = Math.round(Number(r.intervalSec));
  return {
    enabled: r.enabled !== false,
    autoplay: r.autoplay !== false,
    intervalSec: Number.isFinite(iv) ? Math.min(20, Math.max(3, iv)) : 6,
    height: r.height === "compact" ? "compact" : "tall",
    slides,
  };
}
