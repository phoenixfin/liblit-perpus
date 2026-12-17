// Generator barcode Code 39 sebagai SVG murni (tanpa dependensi). Cukup untuk
// kartu anggota & label eksemplar; Code 39 mendukung A-Z 0-9 - . spasi $ / + %.

const PATTERNS: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw",
  "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn",
  A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn",
  F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn",
  P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn",
  Z: "nwwnwnnnn", "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn",
  $: "nwnwnwnnn", "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn", "*": "nwnnwnwnn",
};

export function code39Svg(text: string, opts?: { height?: number; narrow?: number; wide?: number }): string {
  const height = opts?.height ?? 44;
  const n = opts?.narrow ?? 2;
  const w = opts?.wide ?? 5;
  const clean = ("*" + text.toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, "") + "*");
  let x = 10;
  let rects = "";
  for (const ch of clean) {
    const pat = PATTERNS[ch];
    if (!pat) continue;
    for (let i = 0; i < pat.length; i++) {
      const width = pat[i] === "w" ? w : n;
      if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${width}" height="${height}" fill="#111"/>`;
      x += width;
    }
    x += n; // celah antar-karakter
  }
  const totalW = x + 10;
  // aria-label di-escape: string ini di-render via dangerouslySetInnerHTML,
  // jadi teks mentah (mis. memberCode) tak boleh bisa menutup atribut/tag.
  const label = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${height}" viewBox="0 0 ${totalW} ${height}" role="img" aria-label="${label}">${rects}</svg>`;
}
