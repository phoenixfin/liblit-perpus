import "server-only";
import { cookies } from "next/headers";
import { createHmac } from "crypto";
import { staffAuth, ownerCheck } from "@/lib/hub";

// Gerbang panel Kelola dengan peran berlapis.
//  - PIN env ADMIN_PIN  → super-admin (ADMIN), cadangan yang selalu ada.
//  - PIN staf (kat_site_staff via hub) → peran masing-masing (ADMIN/PUSTAKAWAN).
// Cookie = "ROLE.tandaTangan" (HMAC) — tak menyimpan PIN, tak bisa dipalsukan.
const PIN = process.env.ADMIN_PIN || "";
// Secret khusus sesi bila ada (agar bocornya LIBRARY_KEY tak otomatis
// memalsukan cookie); fallback ke LIBRARY_KEY/ADMIN_PIN.
const SECRET = process.env.SESSION_SECRET || process.env.LIBRARY_KEY || process.env.ADMIN_PIN || "dev-secret";
const COOKIE = "kelola";
const TTL_MS = 8 * 60 * 60 * 1000;
export type Role = "ADMIN" | "PUSTAKAWAN";
// Modul yang bisa dibatasi per staf. "*" = semua.
export const PERM_KEYS = ["koleksi", "sirkulasi", "anggota", "laporan", "akuisisi", "rak"] as const;
export type Perm = (typeof PERM_KEYS)[number];

function sign(payload: string) {
  return createHmac("sha256", SECRET).update("kelola:" + payload).digest("hex").slice(0, 32);
}

async function getSession(): Promise<{ role: Role; perms: string } | null> {
  const raw = (await cookies()).get(COOKIE)?.value ?? "";
  // format: ROLE.iat.perms.signature — iat mengikat waktu terbit; perms ("*" atau "a+b") ikut ditandatangani.
  const [role, iat, perms, sig] = raw.split(".");
  if (!role || !iat || !perms || !sig) return null;
  if (sig !== sign(`${role}|${iat}|${perms}`)) return null;
  const issued = Number(iat);
  if (!Number.isFinite(issued) || Date.now() - issued > TTL_MS) return null; // kedaluwarsa sisi server
  return { role: role === "ADMIN" ? "ADMIN" : "PUSTAKAWAN", perms };
}

export async function getRole(): Promise<Role | null> {
  return (await getSession())?.role ?? null;
}

/** Boleh mengakses modul ini? Admin & staf tanpa pembatasan ("*") boleh semua. */
export async function can(perm: Perm): Promise<boolean> {
  const s = await getSession();
  if (!s) return false;
  if (s.role === "ADMIN" || s.perms === "*") return true;
  return s.perms.split("+").includes(perm);
}

export async function allowedPerms(): Promise<"*" | string[]> {
  const s = await getSession();
  if (!s || s.role === "ADMIN" || s.perms === "*") return "*";
  return s.perms.split("+").filter(Boolean);
}

export async function isUnlocked() {
  return (await getRole()) != null;
}
export async function isAdmin() {
  return (await getRole()) === "ADMIN";
}

export type UnlockResult = { ok: true } | { ok: false; error: string };

// PIN (+ kode 2FA bila akunnya mengaktifkan). Gagal 2FA / hub tak terjangkau = tertutup (tidak pernah lolos diam-diam).
export async function unlock(pin: string, code = ""): Promise<UnlockResult> {
  let role: Role | null = null;
  let perms = "*";
  const msg = (e: unknown) => (e instanceof Error ? e.message : "Gagal masuk.");
  if (PIN && pin === PIN) {
    try { await ownerCheck(code.trim() || undefined); role = "ADMIN"; } catch (e) { return { ok: false, error: msg(e) }; }
  } else {
    try {
      const r = await staffAuth(pin, code.trim() || undefined);
      if (r.ok && r.role) {
        role = r.role === "ADMIN" ? "ADMIN" : "PUSTAKAWAN";
        if (role === "PUSTAKAWAN" && Array.isArray(r.perms)) perms = r.perms.filter((p) => (PERM_KEYS as readonly string[]).includes(p)).join("+") || "none";
      }
    } catch (e) {
      const m = msg(e);
      return { ok: false, error: m === "PIN tidak dikenal." || m === "PIN kosong." ? "PIN salah." : m };
    }
  }
  if (!role) return { ok: false, error: "PIN salah." };
  const iat = Date.now();
  const c = await cookies();
  c.set(COOKIE, `${role}.${iat}.${perms}.${sign(`${role}|${iat}|${perms}`)}`, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
  return { ok: true };
}

export async function lock() {
  (await cookies()).delete(COOKIE);
}
