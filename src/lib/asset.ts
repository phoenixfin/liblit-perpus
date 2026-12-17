// URL aset statis situs (public/). Situs bisa dilayani di subpath (APP_BASE_PATH=/src), dan <img> biasa
// tidak memakai basePath otomatis — jadi awalan ditambahkan di sini. URL absolut (http/https/data) dibiarkan.
const BASE = process.env.APP_BASE_PATH || "";
export function asset(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  if (!url.startsWith("/")) return url;
  // sampul yang disimpan lengkap (/src/covers/x.jpg) sudah memuat path situs — jangan diberi awalan lagi
  return BASE && (url === BASE || url.startsWith(BASE + "/")) ? url : BASE + url;
}
