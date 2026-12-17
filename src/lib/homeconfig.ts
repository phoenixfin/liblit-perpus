import { safeUrl } from "./carousel";
import { cleanBlocks, type Block } from "./blocks";

// Pengaturan beranda per perpus (disimpan di theme.home): urutan & tampil/sembunyi bagian, layanan yang ditampilkan,
// teks hero/ajakan, gaya hero, dan info kunjungan (alamat, jam buka, kontak). Semua dibersihkan sebelum dipakai.
export const SECTION_KEYS = ["carousel", "services", "newest", "subjects", "popular", "news", "about", "visit", "cta"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];
/** Kunci bagian beranda: bagian bawaan, atau "block:<id>" untuk blok buatan perpus. */
export type SectionRef = SectionKey | `block:${string}`;
export const SERVICE_KEYS = ["catalog", "newest", "popular", "shelves", "suggest", "guest", "account", "kiosk"] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];
export const HERO_STYLES = ["gradient", "solid", "image"] as const;

export type Contact = { address?: string; hours?: string; phone?: string; whatsapp?: string; email?: string; instagram?: string; mapUrl?: string };
export type HomeConfig = {
  sections: { key: SectionRef; show: boolean }[];
  blocks: Block[];
  services: ServiceKey[];
  heroStyle: (typeof HERO_STYLES)[number];
  heroImage?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  showStats: boolean;
  showHeroCovers: boolean;
  aboutTitle?: string;
  aboutText?: string;
  ctaTitle?: string;
  ctaText?: string;
  contact: Contact;
};

const DEFAULT_SHOW: Record<SectionKey, boolean> = { carousel: true, services: true, newest: true, subjects: true, popular: true, news: true, about: false, visit: true, cta: true };

export function defaultHome(): HomeConfig {
  return {
    sections: SECTION_KEYS.map((key) => ({ key, show: DEFAULT_SHOW[key] })),
    services: [...SERVICE_KEYS], blocks: [], heroStyle: "gradient", showStats: true, showHeroCovers: true, contact: {},
  };
}

const txt = (v: unknown, max: number) => { const s = String(v ?? "").replace(/[ \t]+/g, " ").trim().slice(0, max); return s || undefined; };
const multi = (v: unknown, max: number) => { const s = String(v ?? "").replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean).join("\n").slice(0, max); return s || undefined; };

export function cleanHome(raw: unknown): HomeConfig {
  const d = defaultHome();
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const blocks = cleanBlocks(r.blocks, 12);
  const blockIds = new Set(blocks.map((b) => `block:${b.id}`));
  const given = Array.isArray(r.sections) ? (r.sections as Record<string, unknown>[]) : [];
  const seen = new Set<string>();
  const sections: HomeConfig["sections"] = [];
  for (const s of given) {
    const key = String(s?.key);
    const ok = (SECTION_KEYS as readonly string[]).includes(key) || blockIds.has(key);
    if (ok && !seen.has(key)) { seen.add(key); sections.push({ key: key as SectionRef, show: s.show !== false }); }
  }
  for (const s of d.sections) if (!seen.has(s.key)) sections.push(s); // bagian baru di versi mendatang muncul otomatis
  for (const b of blocks) if (!seen.has(`block:${b.id}`)) sections.push({ key: `block:${b.id}`, show: b.show });
  const services = Array.isArray(r.services) ? (r.services as unknown[]).map(String).filter((x): x is ServiceKey => (SERVICE_KEYS as readonly string[]).includes(x)) : d.services;
  const c = (r.contact && typeof r.contact === "object" ? r.contact : {}) as Record<string, unknown>;
  const wa = String(c.whatsapp ?? "").replace(/[^\d]/g, "").replace(/^0/, "62").slice(0, 16);
  const ig = String(c.instagram ?? "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[^\w.]/g, "").slice(0, 40);
  const mail = String(c.email ?? "").trim();
  return {
    sections, blocks, services,
    heroStyle: (HERO_STYLES as readonly string[]).includes(String(r.heroStyle)) ? (r.heroStyle as HomeConfig["heroStyle"]) : "gradient",
    heroImage: safeUrl(r.heroImage), heroTitle: txt(r.heroTitle, 100), heroSubtitle: txt(r.heroSubtitle, 240),
    showStats: r.showStats !== false, showHeroCovers: r.showHeroCovers !== false,
    aboutTitle: txt(r.aboutTitle, 80), aboutText: multi(r.aboutText, 1200), ctaTitle: txt(r.ctaTitle, 90), ctaText: txt(r.ctaText, 240),
    contact: {
      address: multi(c.address, 240), hours: multi(c.hours, 240), phone: txt(c.phone, 30), whatsapp: wa.length >= 9 ? wa : undefined,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? mail.slice(0, 80) : undefined, instagram: ig || undefined, mapUrl: safeUrl(c.mapUrl),
    },
  };
}

export const hasContact = (c: Contact) => !!(c.address || c.hours || c.phone || c.whatsapp || c.email || c.instagram || c.mapUrl);
