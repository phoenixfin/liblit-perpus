// `npm start` — jalankan bundel standalone bila ada (hasil `npm run build`), kalau tidak `next start`.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const standalone = resolve(".next/standalone/server.js");
if (!existsSync(standalone)) {
  const r = spawnSync("npx", ["next", "start"], { stdio: "inherit", shell: process.platform === "win32" });
  process.exit(r.status ?? 0);
}
process.env.TZ = process.env.TZ || "Asia/Jakarta";
// Next standalone membaca HOSTNAME; di container nilainya nama mesin → tak terjangkau.
process.env.HOSTNAME = "0.0.0.0";
createRequire(import.meta.url)(standalone);
