import type { ThemeConfig } from "./types";
import { cleanDesign, FONT_STACKS, DENSITY_GAP, WIDTH_MAX, SCALE_SIZE } from "./design";

// Sistem tema: setiap perpus bebas mengatur warna, huruf, bentuk, dan gaya hero — tetapi lewat "pagar pengaman"
// supaya situs tetap terbaca dan serasi dengan gaya umum (kontras warna dijaga otomatis, pilihan bentuk terbatas).

export type PresetKey = "hutan" | "samudra" | "terakota" | "anggur" | "tinta" | "mawar" | "emas";
export type Colors = { primary: string; primaryDark: string; accent: string; bg: string; surface: string };

export const PRESETS: Record<PresetKey, { label: string; colors: Colors }> = {
  hutan: { label: "Hutan", colors: { primary: "#0f6b5c", primaryDark: "#0a4f44", accent: "#c8651f", bg: "#faf6ef", surface: "#ffffff" } },
  samudra: { label: "Samudra", colors: { primary: "#1d5fa8", primaryDark: "#123f73", accent: "#c4691a", bg: "#f3f7fb", surface: "#ffffff" } },
  terakota: { label: "Terakota", colors: { primary: "#b4472a", primaryDark: "#7f2e18", accent: "#23706b", bg: "#fbf5ef", surface: "#ffffff" } },
  anggur: { label: "Anggur", colors: { primary: "#6b3fa0", primaryDark: "#43266b", accent: "#b9791a", bg: "#f8f5fc", surface: "#ffffff" } },
  tinta: { label: "Tinta", colors: { primary: "#2f3037", primaryDark: "#16171b", accent: "#c8402a", bg: "#f6f6f3", surface: "#ffffff" } },
  emas: { label: "Emas", colors: { primary: "#8a6508", primaryDark: "#523b04", accent: "#b8860b", bg: "#fbf7ea", surface: "#ffffff" } },
  mawar: { label: "Mawar", colors: { primary: "#b03060", primaryDark: "#7a1f44", accent: "#23806b", bg: "#fdf5f7", surface: "#ffffff" } },
};
export const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[];

// Hanya izinkan nilai warna CSS yang aman (hex / rgb() / hsl() / nama warna).
// Nilai ini disuntik ke <style> di halaman publik, jadi wajib divalidasi untuk
// mencegah XSS (mis. "red}</style><script>…").
export function safeColor(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s || s.length > 32) return null;
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
  if (/^(rgb|rgba|hsl|hsla)\(\s*[0-9.,%\s/]+\)$/.test(s)) return s;
  if (/^[a-zA-Z]{1,20}$/.test(s)) return s; // nama warna CSS (red, teal, dsb.)
  return null;
}

// ---- kontras (WCAG) — hanya untuk warna heksadesimal; format lain dilewati ----
function hexRgb(h: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h.trim());
  if (!m) return null;
  let x = m[1];
  if (x.length === 3) x = x.split("").map((c) => c + c).join("");
  return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)];
}
const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
function lum([r, g, b]: [number, number, number]) {
  const f = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
/** Rasio kontras warna terhadap putih (1–21); null bila bukan heksadesimal. */
export function contrastOnWhite(hex: string): number | null {
  const c = hexRgb(hex);
  return c ? 1.05 / (lum(c) + 0.05) : null;
}
/** Gelapkan bertahap sampai kontras terhadap putih ≥ min. Kembalikan warna baru + apakah diubah. */
export function ensureOnWhite(hex: string, min: number): { color: string; changed: boolean } {
  const c = hexRgb(hex);
  if (!c) return { color: hex, changed: false };
  let cur = c; let changed = false;
  for (let i = 0; i < 30 && 1.05 / (lum(cur) + 0.05) < min; i++) {
    cur = [cur[0] * 0.92, cur[1] * 0.92, cur[2] * 0.92] as [number, number, number]; changed = true;
  }
  return { color: changed ? toHex(...cur) : hex, changed };
}

export type ResolvedColors = Colors & { notes: string[] };
/** Warna akhir: preset sebagai dasar, isian perpus menimpa, lalu dijaga kontrasnya. */
export function resolveColors(theme: ThemeConfig): ResolvedColors {
  const base = PRESETS[(theme.preset && theme.preset in PRESETS ? theme.preset : "hutan") as PresetKey].colors;
  const c = theme.colors ?? {};
  const pick = (k: keyof Colors) => safeColor((c as Record<string, string | undefined>)[k]) ?? base[k];
  const out: Colors = { primary: pick("primary"), primaryDark: pick("primaryDark"), accent: pick("accent"), bg: pick("bg"), surface: pick("surface") };
  // bila perpus hanya mengisi warna primer, turunkan versi gelapnya otomatis
  if (!safeColor(c.primaryDark) && safeColor(c.primary)) out.primaryDark = `color-mix(in srgb, ${out.primary} 62%, #000)`;
  const notes: string[] = [];
  const p = ensureOnWhite(out.primary, 4.5); if (p.changed) { out.primary = p.color; notes.push("primary"); }
  const d = ensureOnWhite(out.primaryDark, 7); if (d.changed) { out.primaryDark = d.color; notes.push("primaryDark"); }
  const a = ensureOnWhite(out.accent, 3.2); if (a.changed) { out.accent = a.color; notes.push("accent"); }
  return { ...out, notes };
}

const RADII: Record<string, Record<string, string>> = {
  sharp: { "--radius-md": ".125rem", "--radius-lg": ".2rem", "--radius-xl": ".25rem", "--radius-2xl": ".3rem", "--radius-3xl": ".4rem" },
  soft: {},
  round: { "--radius-lg": ".75rem", "--radius-xl": "1rem", "--radius-2xl": "1.5rem", "--radius-3xl": "2.25rem" },
};
const BTN: Record<string, string> = { pill: "9999px", rounded: ".75rem", square: ".25rem" };

/** Peta variabel CSS dari tema — dipakai server (disuntik ke <head>) dan klien (pratinjau editor). */
export function themeStyle(theme: ThemeConfig): Record<string, string> {
  const c = resolveColors(theme);
  const d = cleanDesign(theme);
  const v: Record<string, string> = {
    "--primary": c.primary, "--primary-dark": c.primaryDark, "--accent": c.accent, "--bg": c.bg, "--surface": c.surface,
    "--font-body": FONT_STACKS[d.fontBody].css,
    "--font-display": FONT_STACKS[d.fontHeading].css,
    "--section-gap": DENSITY_GAP[d.density],
    "--container-6xl": WIDTH_MAX[d.width],
    "--root-size": SCALE_SIZE[d.scale],
    "--btn-radius": BTN[theme.buttons ?? "pill"] ?? BTN.pill,
    ...(RADII[theme.radius ?? "soft"] ?? {}),
  };
  return v;
}

// CSS variabel tema yang disuntik ke <head> — inilah yang membuat tiap situs
// perpus tampil beda meski sistemnya sama.
export function themeVars(theme: ThemeConfig): string {
  return `:root{${Object.entries(themeStyle(theme)).map(([k, val]) => `${k}:${val}`).join(";")}}`;
}
