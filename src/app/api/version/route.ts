import pkg from "../../../../package.json";
import next from "next/package.json";
import { getConfig } from "@/lib/hub";

export const dynamic = "force-dynamic";

// Dipakai hub (Pantau Situs & wizard pemasangan): situs hidup, versinya, dan apakah pengaturannya lengkap.
// Hanya ya/tidak dan slug publik — tidak pernah nilai kunci atau PIN.
export async function GET() {
  let library: string | undefined;
  try { library = (await getConfig()).library.slug; } catch { /* kunci salah / hub tak terjangkau */ }
  return Response.json(
    { app: "perpus-web", version: pkg.version, next: next.version, hub: !!library, pin: !!process.env.ADMIN_PIN, library },
    { headers: { "cache-control": "no-store" } },
  );
}
