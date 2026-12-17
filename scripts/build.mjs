// `npm run build` untuk hosting bersama (hPanel Node.js Web App):
// webpack (Turbopack panik di sana), satu proses, lalu salin aset ke bundel standalone.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync } from "node:fs";

const r = spawnSync("npx", ["next", "build", "--webpack"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, LOW_RESOURCE_BUILD: "1" },
});
if (r.status !== 0) process.exit(r.status ?? 1);

const sa = ".next/standalone";
if (!existsSync(`${sa}/server.js`)) {
  console.error("[build] .next/standalone/server.js tidak ada — pastikan next.config output: 'standalone'");
  process.exit(1);
}
cpSync(".next/static", `${sa}/.next/static`, { recursive: true });
if (existsSync("public")) cpSync("public", `${sa}/public`, { recursive: true });
console.log("[build] selesai — jalankan dengan `npm start`");
