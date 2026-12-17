import "server-only";
import { cookies } from "next/headers";
import { createHmac } from "crypto";

// Sesi area anggota publik. Cookie = memberId.signature (HMAC dgn kunci server).
// Tak menyimpan PIN; hanya bukti login yang ditandatangani server.
const SECRET = process.env.LIBRARY_KEY || "dev-secret";
const COOKIE = "akun";

function sign(memberId: string) {
  return createHmac("sha256", SECRET).update(memberId).digest("hex").slice(0, 32);
}

export async function setMemberSession(memberId: string) {
  const c = await cookies();
  c.set(COOKIE, `${memberId}.${sign(memberId)}`, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function getMemberSession(): Promise<string | null> {
  const c = await cookies();
  const raw = c.get(COOKIE)?.value ?? "";
  const [memberId, sig] = raw.split(".");
  if (!memberId || !sig) return null;
  return sig === sign(memberId) ? memberId : null;
}

export async function clearMemberSession() {
  (await cookies()).delete(COOKIE);
}
