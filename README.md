# perpus-web — situs katalog milik perpustakaan

Template situs katalog yang **dimiliki & dikelola oleh masing-masing perpustakaan**
(domain sendiri), tapi datanya hidup di **hub pusat** `lib.literasibandung.id`.
Sistemnya sama untuk semua perpus; **tema, warna, dan konfigurasi katalogisasi
bisa dikustom** per perpus. Ini sisi "SLiMS/Libib per-perpus"; hub adalah
pemusat database + union catalog.

```
  Perpus A (domain-a.id) ─┐
  Perpus B (domain-b.id) ─┼──►  HUB  lib.literasibandung.id  (DB + union catalog)
  Perpus C (…)          ─┘        /api/lib/*  (auth: X-Library-Key)
        (perpus-web)                    (katalog/)
```

## Menjalankan / deploy untuk satu perpus

1. **Minta kunci API** ke Admin Aliansi. Di hub: `/aliansi/perpustakaan` → perpus
   aktif → "Kunci API situs perpus". (Perpus harus sudah di-*onboard* — itulah
   pendataan "kesediaan perpus" yang dikontrol admin, bukan berdasar keanggotaan.)
2. Buat `.env.local`:
   ```env
   HUB_API=https://lib.literasibandung.id
   LIBRARY_KEY=lbk_xxxxxxxx   # kunci dari admin
   ADMIN_PIN=1234             # PIN masuk panel /kelola (ganti!)
   ```
3. `npm install && npm run build && npm run start` (atau deploy ke hosting/Vercel
   milik perpus). Karena hanya klien API, bisa di hosting/domain mana pun.

Satu deploy = satu perpus (dibedakan oleh `LIBRARY_KEY`).

## Yang bisa dikustom (panel `/kelola`, dijaga PIN)

- **Tema** (`/kelola/tema`): nama tampil, tagline, logo, font, dan palet warna
  (primer, aksen, latar, kartu). Disuntik sebagai CSS variable → situs langsung
  berganti rupa. Yang tetap sama: nada dasar & sistem "Literasi Bandung".
- **Katalogisasi** (`/kelola/katalogisasi`):
  - field standar mana yang **tampil / wajib** di form,
  - **field bibliografi custom** milik perpus (mis. "Kondisi Fisik", tipe
    teks/angka/pilihan) — nilainya disimpan per-eksemplar di hub,
  - daftar **lokasi rak**, **tipe koleksi**,
  - **prefix barcode** & tata letak label.
- **Tambah Buku** (`/kelola/tambah`): form mengikuti konfigurasi di atas; dedup
  otomatis ke pool bibliografi bersama se-Bandung.
- **Sirkulasi** (`/kelola/sirkulasi`): pinjam/kembali dasar — anggota & aturan
  pinjam berlaku dari sistem pusat (satu kartu se-Bandung).

## Arsitektur

- **Semua data di hub.** App ini tak punya database; `src/lib/hub.ts` memanggil
  `/api/lib/*` dengan header `x-library-key`. Kunci rahasia (server-side saja).
- **Tema dinamis.** `layout.tsx` memuat config saat render dan menyuntik CSS var
  (`src/lib/theme.ts`).
- **Auth panel.** PIN sederhana (`src/lib/auth-site.ts`, cookie hash-PIN). Untuk
  produksi bisa dinaikkan ke SSO akun Literasi Bandung nanti.

## Endpoint hub yang dipakai

`GET/PUT /api/lib/config` · `GET/POST /api/lib/catalog` · `GET/POST /api/lib/masters`
· `GET/POST /api/lib/circulation` — semuanya auth via `X-Library-Key`, CORS terbuka
(auth pakai kunci, bukan cookie).
