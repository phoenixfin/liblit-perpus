// Kamus terjemahan (murni data, aman dipakai di server maupun klien).
// Dua jenis kunci:
//  1) kunci bernama ("nav.catalog") → id/en di bawah;
//  2) teks sumber Indonesia langsung ("Simpan") → padanan Inggris di ./en/*.ts; tak ada padanan = tampil apa adanya.
import { EN_TEXT } from "./en";

export const LOCALES = ["id", "en"] as const;
export type Locale = (typeof LOCALES)[number];

const id = {
  "nav.catalog": "Katalog", "nav.suggest": "Usulkan", "nav.guest": "Buku Tamu", "nav.account": "Akun", "nav.manage": "Kelola",
  "footer.managed": "katalog dikelola mandiri di sistem", "footer.made": "Dibuat dengan ❤️ untuk Warga Bandung",
  "home.title": "Katalog {name}", "home.sub": "Cari koleksi kami di sini.", "home.placeholder": "Judul, pengarang, subjek, atau ISBN…",
  "home.search": "Cari", "home.adv": "Pencarian lanjutan", "home.f.title": "Judul", "home.f.author": "Pengarang", "home.f.subject": "Subjek",
  "home.f.isbn": "ISBN/ISSN", "home.f.year": "Tahun", "home.f.allMedia": "Semua jenis media", "home.apply": "Terapkan",
  "home.count": "{n} judul", "home.forQ": "untuk", "home.avail": "{a}/{b} tersedia", "home.allOut": "Dipinjam semua",
  "home.none": "Belum ada yang cocok 📚", "home.tryOther": "Coba kata kunci lain.", "home.cataloging": "Koleksi sedang dikatalogkan.",
  "home.suggestThis": "💡 Usulkan buku ini", "home.prev": "← Sebelumnya", "home.next": "Berikutnya →", "home.page": "Halaman {p} dari {n}",
  "gate.title": "Panel Kelola 🔑", "gate.sub": "Masukkan PIN pengelola perpus.", "gate.pin": "PIN", "gate.code": "Kode 2FA (bila diaktifkan)", "gate.enter": "Masuk", "gate.exit": "Keluar",
  "panel": "Panel Kelola", "role.admin": "Admin", "role.librarian": "Pustakawan",
  "tab.summary": "Ringkasan", "tab.collection": "Koleksi", "tab.add": "Tambah", "tab.io": "Impor/Ekspor", "tab.serials": "Berkala", "tab.acq": "Akuisisi",
  "tab.shelves": "Rak kurasi", "tab.members": "Anggota", "tab.circ": "Sirkulasi", "tab.holds": "Hold", "tab.xb": "Antar-perpus", "tab.requests": "Permintaan",
  "tab.stocktake": "Opname", "tab.reports": "Laporan", "tab.cataloging": "Katalogisasi", "tab.theme": "Tampilan", "tab.home": "Beranda", "tab.staff": "Staf", "tab.pages": "Halaman", "tab.labels": "Label & kartu", "tab.sru": "Salin katalog", "tab.reviews": "Ulasan", "tab.rules": "Aturan pinjam", "tab.log": "Log aktivitas", "tab.authority": "Otoritas", "tab.class": "Klasifikasi", "tab.events": "Agenda",
  "grp.collection": "Koleksi", "grp.catalog": "Katalog", "grp.inventory": "Inventaris & pengadaan", "grp.readers": "Interaksi pembaca", "grp.circ": "Sirkulasi", "grp.people": "Anggota", "grp.reports": "Laporan", "grp.site": "Situs publik", "grp.admin": "Pengaturan",
  "xb.title": "Pinjam antar-perpustakaan 🔄", "xb.tab.out": "Permintaan kita ({n})", "xb.tab.in": "Permintaan masuk ({n})", "xb.tab.search": "Cari & minta", "xb.tab.done": "Riwayat",
  "xb.empty.out": "Tidak ada permintaan aktif. Gunakan tab “Cari & minta”.", "xb.empty.in": "Belum ada permintaan dari perpus lain.", "xb.empty.done": "Belum ada riwayat.",
  "xb.st.REQUESTED": "Menunggu persetujuan", "xb.st.APPROVED": "Disetujui — belum dikirim", "xb.st.SHIPPED": "Dalam pengiriman", "xb.st.RECEIVED": "Sudah tiba — menunggu diambil anggota",
  "xb.st.ON_LOAN": "Dipinjam anggota", "xb.st.RETURNED": "Dikembalikan anggota — belum dikirim balik", "xb.st.SHIPPED_BACK": "Dikirim balik ke pemilik",
  "xb.st.COMPLETED": "Selesai", "xb.st.REJECTED": "Ditolak", "xb.st.CANCELLED": "Dibatalkan",
  "xb.a.cancel": "Batalkan", "xb.a.receive": "Buku sudah tiba", "xb.a.handover": "Serahkan ke anggota", "xb.a.shipBackCancel": "Anggota batal — kirim balik",
  "xb.a.memberReturn": "Anggota mengembalikan", "xb.a.shipBack": "Kirim balik ke pemilik", "xb.a.approve": "Setujui & tahan eksemplar", "xb.a.reject": "Tolak",
  "xb.a.ship": "Kirim (catat pinjaman)", "xb.a.receiveBack": "Terima kembali",
  "xb.request": "Minta untuk anggota", "xb.memberNo": "Nomor anggota *", "xb.note": "Catatan",
  "totp.enabled": "2FA aktif. Simpan kode cadangan ini (hanya tampil sekali):", "totp.recoveryHint": "Tiap kode bisa dipakai satu kali bila ponsel hilang.",
  "totp.on": "aktif", "totp.off": "mati", "totp.disable": "Matikan", "totp.enable": "Aktifkan 2FA", "totp.confirm": "Konfirmasi",
  "totp.step1": "Tambahkan akun ini ke aplikasi autentikator (Google Authenticator, Authy, dll.) dengan memasukkan kunci ini, lalu ketik kode 6 digitnya.",
  "totp.openApp": "Buka di aplikasi autentikator", "totp.code": "Kode 6 digit",
  "staff.2fa": "Verifikasi 2 langkah", "staff.owner": "Akun utama (PIN env)",
  "lang.label": "Bahasa",
  "nav.home": "Beranda", "nav.shelves": "Rak Pilihan", "nav.skip": "Lewati ke konten",
  "footer.blurb": "Perpustakaan komunitas — buka untuk semua yang ingin membaca, belajar, dan berbagi.", "footer.explore": "Jelajahi", "footer.service": "Layanan", "home.f.kiosk": "Pinjam mandiri (kiosk)",
} as const;

export type Key = keyof typeof id;

const en: Partial<Record<Key, string>> = {
  "nav.catalog": "Catalog", "nav.suggest": "Suggest", "nav.guest": "Guest Book", "nav.account": "Account", "nav.manage": "Manage",
  "footer.managed": "catalog self-managed on", "footer.made": "Made with ❤️ for the people of Bandung",
  "home.title": "{name} Catalog", "home.sub": "Search our collection here.", "home.placeholder": "Title, author, subject, or ISBN…",
  "home.search": "Search", "home.adv": "Advanced search", "home.f.title": "Title", "home.f.author": "Author", "home.f.subject": "Subject",
  "home.f.isbn": "ISBN/ISSN", "home.f.year": "Year", "home.f.allMedia": "All media types", "home.apply": "Apply",
  "home.count": "{n} titles", "home.forQ": "for", "home.avail": "{a}/{b} available", "home.allOut": "All on loan",
  "home.none": "No matches yet 📚", "home.tryOther": "Try other keywords.", "home.cataloging": "The collection is being catalogued.",
  "home.suggestThis": "💡 Suggest this book", "home.prev": "← Previous", "home.next": "Next →", "home.page": "Page {p} of {n}",
  "gate.title": "Management panel 🔑", "gate.sub": "Enter the library staff PIN.", "gate.pin": "PIN", "gate.code": "2FA code (if enabled)", "gate.enter": "Sign in", "gate.exit": "Sign out",
  "panel": "Management panel", "role.admin": "Admin", "role.librarian": "Librarian",
  "tab.summary": "Overview", "tab.collection": "Collection", "tab.add": "Add", "tab.io": "Import/Export", "tab.serials": "Serials", "tab.acq": "Acquisitions",
  "tab.shelves": "Curated shelves", "tab.members": "Members", "tab.circ": "Circulation", "tab.holds": "Holds", "tab.xb": "Interlibrary", "tab.requests": "Requests",
  "tab.stocktake": "Stocktake", "tab.reports": "Reports", "tab.cataloging": "Cataloging", "tab.theme": "Appearance", "tab.home": "Homepage", "tab.staff": "Staff", "tab.pages": "Pages", "tab.labels": "Labels & cards", "tab.sru": "Copy cataloging", "tab.reviews": "Reviews", "tab.rules": "Loan rules", "tab.log": "Activity log", "tab.authority": "Authorities", "tab.class": "Classification", "tab.events": "Events",
  "grp.collection": "Collection", "grp.catalog": "Catalog", "grp.inventory": "Inventory & acquisitions", "grp.readers": "Reader engagement", "grp.circ": "Circulation", "grp.people": "Members", "grp.reports": "Reports", "grp.site": "Public site", "grp.admin": "Settings",
  "xb.title": "Interlibrary loan 🔄", "xb.tab.out": "Our requests ({n})", "xb.tab.in": "Incoming requests ({n})", "xb.tab.search": "Search & request", "xb.tab.done": "History",
  "xb.empty.out": "No active requests. Use the “Search & request” tab.", "xb.empty.in": "No requests from other libraries yet.", "xb.empty.done": "No history yet.",
  "xb.st.REQUESTED": "Awaiting approval", "xb.st.APPROVED": "Approved — not shipped yet", "xb.st.SHIPPED": "In transit", "xb.st.RECEIVED": "Arrived — waiting for member pickup",
  "xb.st.ON_LOAN": "On loan to member", "xb.st.RETURNED": "Returned by member — not sent back yet", "xb.st.SHIPPED_BACK": "Sent back to owner",
  "xb.st.COMPLETED": "Completed", "xb.st.REJECTED": "Rejected", "xb.st.CANCELLED": "Cancelled",
  "xb.a.cancel": "Cancel", "xb.a.receive": "Book has arrived", "xb.a.handover": "Hand over to member", "xb.a.shipBackCancel": "Member declined — send back",
  "xb.a.memberReturn": "Member returned it", "xb.a.shipBack": "Send back to owner", "xb.a.approve": "Approve & hold a copy", "xb.a.reject": "Reject",
  "xb.a.ship": "Ship (record loan)", "xb.a.receiveBack": "Receive back",
  "xb.request": "Request for member", "xb.memberNo": "Member number *", "xb.note": "Note",
  "totp.enabled": "2FA is on. Save these recovery codes (shown only once):", "totp.recoveryHint": "Each code works once if the phone is lost.",
  "totp.on": "on", "totp.off": "off", "totp.disable": "Turn off", "totp.enable": "Enable 2FA", "totp.confirm": "Confirm",
  "totp.step1": "Add this account to an authenticator app (Google Authenticator, Authy, …) by entering this key, then type the 6-digit code.",
  "totp.openApp": "Open in authenticator app", "totp.code": "6-digit code",
  "staff.2fa": "Two-step verification", "staff.owner": "Main account (env PIN)",
  "lang.label": "Language",
  "nav.home": "Home", "nav.shelves": "Curated Shelves", "nav.skip": "Skip to content",
  "footer.blurb": "A community library — open to everyone who wants to read, learn, and share.", "footer.explore": "Explore", "footer.service": "Services", "home.f.kiosk": "Self-checkout (kiosk)",
};


const DICT: Record<Locale, Partial<Record<Key, string>>> = { id, en };

export type TFn = (key: string, vars?: Record<string, string | number>) => string;

export function makeT(locale: Locale): TFn {
  return (key, vars) => {
    let s: string;
    if (key in id) s = DICT[locale][key as Key] ?? id[key as Key];
    else s = locale === "en" ? EN_TEXT[key] ?? key : key;
    return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? "")) : s;
  };
}

/** Ambil semua kunci berawalan `prefix.` jadi objek polos (utk dikirim ke komponen klien). */
export function bundle(t: TFn, prefix: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(id) as Key[]) if (k.startsWith(prefix + ".")) out[k.slice(prefix.length + 1)] = t(k);
  return out;
}
