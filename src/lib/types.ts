// Bentuk konfigurasi kustomisasi perpus (cermin tipe di hub).

export type ThemeConfig = {
  name?: string;
  tagline?: string;
  logoUrl?: string;
  font?: "sans" | "serif";
  colors?: {
    primary?: string;
    primaryDark?: string;
    accent?: string;
    bg?: string;
    surface?: string;
  };
  carousel?: import("./carousel").CarouselConfig;
  home?: import("./homeconfig").HomeConfig;
  /** pilihan struktur & gaya (huruf, header, hero, footer, navigasi…) — dibersihkan oleh cleanDesign */
  design?: Partial<import("./design").Design>;
  /** halaman buatan perpus (Tentang, Aturan, …) — dibersihkan oleh cleanPages */
  pages?: import("./blocks").Page[];
  /** gaya umum yang bisa dipilih perpus (semua punya batas aman) */
  preset?: "hutan" | "samudra" | "terakota" | "anggur" | "tinta" | "mawar" | "emas";
  headingFont?: "serif" | "sans";
  radius?: "sharp" | "soft" | "round";
  buttons?: "pill" | "rounded" | "square";
};

export type StandardFieldKey =
  | "subtitle" | "sor" | "isbn" | "edition" | "publisher" | "pubPlace" | "publishYear"
  | "collation" | "seriesTitle" | "language" | "gmd" | "contentType" | "mediaType"
  | "carrierType" | "frequency" | "genre" | "subjects" | "ddc" | "classification"
  | "callNumber" | "description" | "specDetail" | "coverUrl";

export type CustomField = {
  key: string;
  label: string;
  type: "text" | "number" | "select";
  options?: string[];
};

export type CatalogConfig = {
  standard: Partial<Record<StandardFieldKey, { show: boolean; required: boolean }>>;
  customFields: CustomField[];
  shelves: string[];
  labelLayout: "qr" | "grid";
};

export const STANDARD_FIELDS: { key: StandardFieldKey; label: string }[] = [
  { key: "subtitle", label: "Anak judul" },
  { key: "sor", label: "Pernyataan tanggung jawab" },
  { key: "isbn", label: "ISBN/ISSN" },
  { key: "edition", label: "Edisi" },
  { key: "publisher", label: "Penerbit" },
  { key: "pubPlace", label: "Tempat terbit" },
  { key: "publishYear", label: "Tahun terbit" },
  { key: "collation", label: "Kolasi (deskripsi fisik)" },
  { key: "seriesTitle", label: "Judul seri" },
  { key: "language", label: "Bahasa" },
  { key: "gmd", label: "Jenis media (GMD)" },
  { key: "contentType", label: "Tipe konten (RDA)" },
  { key: "mediaType", label: "Tipe media (RDA)" },
  { key: "carrierType", label: "Tipe wadah (RDA)" },
  { key: "frequency", label: "Frekuensi (berkala)" },
  { key: "genre", label: "Genre" },
  { key: "subjects", label: "Subjek" },
  { key: "ddc", label: "Klasifikasi DDC" },
  { key: "classification", label: "Klasifikasi" },
  { key: "callNumber", label: "No. panggil" },
  { key: "description", label: "Abstrak/catatan" },
  { key: "specDetail", label: "Info detail spesifik" },
  { key: "coverUrl", label: "URL sampul" },
];

// Kosakata terkendali (standar; tak perlu master DB).
export const AUTHOR_TYPES: { value: string; label: string }[] = [
  { value: "p", label: "Orang" },
  { value: "o", label: "Badan/Organisasi" },
  { value: "c", label: "Konferensi" },
];
export const AUTHOR_ROLES: { value: number; label: string }[] = [
  { value: 1, label: "Pengarang utama" },
  { value: 2, label: "Pengarang tambahan" },
  { value: 3, label: "Editor" },
  { value: 4, label: "Penerjemah" },
  { value: 5, label: "Ilustrator" },
  { value: 6, label: "Penyunting" },
  { value: 9, label: "Kreator" },
  { value: 10, label: "Kontributor" },
];
export const SUBJECT_TYPES: { value: string; label: string }[] = [
  { value: "t", label: "Topik" },
  { value: "g", label: "Geografis" },
  { value: "n", label: "Nama" },
  { value: "tm", label: "Temporal" },
  { value: "gr", label: "Genre" },
];
export const RDA_CONTENT = ["teks", "gambar diam", "gambar bergerak", "suara terekam", "musik notasi", "data komputer", "objek tiga dimensi"];
export const RDA_MEDIA = ["tanpa perantara", "komputer", "audio", "video", "proyeksi", "mikroform"];
export const RDA_CARRIER = ["volume", "lembar", "cakram komputer", "cakram audio", "online resource", "cakram video"];
export const LANGUAGES: { value: string; label: string }[] = [
  { value: "id", label: "Indonesia" },
  { value: "en", label: "Inggris" },
  { value: "ar", label: "Arab" },
  { value: "jv", label: "Jawa" },
  { value: "su", label: "Sunda" },
  { value: "zh", label: "Mandarin" },
  { value: "ja", label: "Jepang" },
  { value: "other", label: "Lainnya" },
];
export const GMD_LIST = ["Buku", "Majalah", "Surat kabar", "Peta", "Rekaman suara", "Video", "Sumber elektronik", "Manuskrip", "Gambar", "Objek"];

// Preset field khas jenis media (gaya Libib multi-media). Muncul saat GMD cocok.
export const MEDIA_PRESETS: Record<string, { key: string; label: string }[]> = {
  Video: [
    { key: "director", label: "Sutradara" },
    { key: "cast", label: "Pemeran" },
    { key: "runtime", label: "Durasi (menit)" },
    { key: "studio", label: "Studio / Rumah produksi" },
    { key: "ageRating", label: "Rating usia" },
  ],
  "Rekaman suara": [
    { key: "artist", label: "Artis / Musisi" },
    { key: "label", label: "Label rekaman" },
    { key: "format", label: "Format (CD/Vinyl/Digital)" },
    { key: "duration", label: "Durasi" },
  ],
  "Sumber elektronik": [
    { key: "platform", label: "Platform" },
    { key: "developer", label: "Pengembang" },
    { key: "ageRating", label: "Rating usia (PEGI/ESRB)" },
  ],
  Peta: [
    { key: "scale", label: "Skala" },
    { key: "coordinates", label: "Koordinat / cakupan" },
  ],
};
