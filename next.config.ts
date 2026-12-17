import type { NextConfig } from "next";

// Situs perpus bisa di-host di root domain sendiri (APP_BASE_PATH kosong) ATAU
// sebagai subpath, mis. lib.literasibandung.id/src (APP_BASE_PATH=/src).
// basePath dibaca dari env agar satu basis kode melayani keduanya.
const BASE = process.env.APP_BASE_PATH || "";

// Build di hosting bersama (scripts/build.mjs): satu proses, tanpa worker paralel.
const low = process.env.LOW_RESOURCE_BUILD === "1";

const nextConfig: NextConfig = {
  ...(low && {
    experimental: {
      cpus: 1,
      webpackBuildWorker: false,
      parallelServerCompiles: false,
      parallelServerBuildTraces: false,
      webpackMemoryOptimizations: true,
    },
  }),
  ...(BASE ? { basePath: BASE } : {}),
  env: { NEXT_PUBLIC_BASE_PATH: BASE },
  output: "standalone",
  images: { unoptimized: true },
};

export default nextConfig;
