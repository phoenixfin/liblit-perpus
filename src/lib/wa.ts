// Tautan WhatsApp klik-untuk-chat (wa.me) — tanpa API/infra. Pustakawan tinggal
// menekan; pesan sudah terisi. Cocok utk perpus komunitas Indonesia (WA dominan).

/** Normalkan nomor Indonesia ke format 62xxxx untuk wa.me. */
export function waPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = String(phone).replace(/[^0-9]/g, "");
  if (d.startsWith("620")) d = "62" + d.slice(3);
  else if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (!d.startsWith("62")) d = "62" + d;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

export function waLink(phone: string | null | undefined, message: string): string | null {
  const p = waPhone(phone);
  return p ? `https://wa.me/${p}?text=${encodeURIComponent(message)}` : null;
}

// Template pesan Bahasa (ramah, singkat).
const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(nama|judul|perpus|tanggal|hari)\}/g, (_, k: string) => String(v[k] ?? ""));

export function msgOverdue(lib: string, name: string, title: string, lateDays: number, tpl?: string): string {
  if (tpl) return fill(tpl, { nama: name, judul: title, perpus: lib, hari: lateDays });
  return `Halo ${name} 🙏\nBuku "${title}" yang kamu pinjam dari ${lib} sudah telat ${lateDays} hari. Mohon segera dikembalikan ya. Terima kasih!`;
}
export function msgDueToday(lib: string, name: string, title: string, tpl?: string): string {
  if (tpl) return fill(tpl, { nama: name, judul: title, perpus: lib });
  return `Halo ${name} 😊\nPengingat: buku "${title}" dari ${lib} jatuh tempo hari ini. Silakan kembalikan atau perpanjang. Terima kasih!`;
}
export function msgReady(lib: string, name: string, title: string, tpl?: string): string {
  if (tpl) return fill(tpl, { nama: name, judul: title, perpus: lib, tanggal: "" });
  return `Halo ${name} 🎉\nBuku pesananmu "${title}" sudah siap diambil di ${lib}. Ditunggu ya!`;
}
