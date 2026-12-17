// Padanan Inggris untuk teks sumber Indonesia. Dipecah per area agar mudah dirawat.
import { EN_KOLEKSI } from "./koleksi";
import { EN_SIRKULASI } from "./sirkulasi";
import { EN_AKUISISI } from "./akuisisi";
import { EN_PENGATURAN } from "./pengaturan";
import { EN_PUBLIK } from "./publik";

export const EN_TEXT: Record<string, string> = { ...EN_KOLEKSI, ...EN_SIRKULASI, ...EN_AKUISISI, ...EN_PENGATURAN, ...EN_PUBLIK };
