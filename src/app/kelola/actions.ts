"use server";

import { revalidatePath } from "next/cache";
import { unlock, lock, isUnlocked, isAdmin, can, type Perm } from "@/lib/auth-site";
import {
  acquire, manageShelf, interloanCall, getConfig,
  listCatalog, saveConfig, addBook, editBiblio, manageMasters, searchAuthorities, isbnLookup, importMarc, manageItem,
  searchMembers, getMemberSession, manageMember, manageMemberType, manageLoanRule, manageHoliday, circulate, importCsv,
  manageSerial, manageStocktake, manageStaff, totpCall, deleteReview, manageRequest, moderateReview, bulkMembers, purgeOrphans, waTest,
  manageLocalClass, manageEvent,
} from "@/lib/hub";
import type { CatalogConfig, CustomField, ThemeConfig } from "@/lib/types";
import { getT } from "@/lib/i18n";
import { cleanCarousel, safeUrl } from "@/lib/carousel";
import { cleanHome } from "@/lib/homeconfig";
import { cleanDesign } from "@/lib/design";
import { cleanPages } from "@/lib/blocks";
import { safeColor, PRESET_KEYS } from "@/lib/theme";

export type State = { error?: string; message?: string };

// Catatan basePath: JANGAN redirect(path(...)) dari server action. Next
// menaruh redirectUrl mentah di header `x-action-redirect` (klien menambah
// basePath sendiri) TAPI juga membangun target pra-stream RSC dengan
// menambah basePath lagi (getAppRelativeRedirectUrl) → "/src" + "/src/kelola"
// = "/src/src/kelola" (404). Flight data 404 itu ikut ter-render walau URL
// benar. Solusinya: tak usah redirect — cukup set cookie, lalu re-render
// otomatis pasca-action membaca cookie baru & gerbang PIN di layout berbalik.
export async function unlockAction(_prev: State, formData: FormData): Promise<State> {
  const r = await unlock(String(formData.get("pin") ?? ""), String(formData.get("code") ?? ""));
  if (!r.ok) return { error: r.error };
  revalidatePath("/kelola", "layout");
  return { message: "Terbuka." };
}

export async function lockAction() {
  await lock();
  revalidatePath("/kelola", "layout");
}

async function guard(perm?: Perm) {
  if (!(await isUnlocked())) throw new Error("LOCKED");
  if (perm && !(await can(perm))) throw new Error("FORBIDDEN: akunmu tidak punya akses ke modul " + perm + ".");
}
async function adminGuard() {
  if (!(await isAdmin())) throw new Error("FORBIDDEN: butuh peran Admin.");
}

// ---------- 2FA (Admin saja) ----------
export type TotpState = State & { secret?: string; uri?: string; recovery?: string[]; subject?: string };
export async function totpBeginAction(_prev: TotpState, formData: FormData): Promise<TotpState> {
  await adminGuard();
  try {
    const r = await totpCall({ op: "totpBegin", subject: String(formData.get("subject") ?? "") });
    revalidatePath("/kelola/staf");
    return { secret: r.secret, uri: r.uri };
  } catch (e) { return { error: (e as Error).message }; }
}
export async function totpEnableAction(_prev: TotpState, formData: FormData): Promise<TotpState> {
  await adminGuard();
  try {
    const r = await totpCall({ op: "totpEnable", subject: String(formData.get("subject") ?? ""), code: String(formData.get("code") ?? "") });
    revalidatePath("/kelola/staf");
    return { recovery: r.recoveryCodes ?? [] };
  } catch (e) { return { error: (e as Error).message }; }
}
export async function totpDisableAction(formData: FormData): Promise<void> {
  await adminGuard();
  await totpCall({ op: "totpDisable", subject: String(formData.get("subject") ?? "") });
  revalidatePath("/kelola/staf");
}

// ---------- Staf (Admin saja) ----------
export async function saveStaffAction(formData: FormData): Promise<void> {
  await adminGuard();
  await manageStaff({ op: "add", name: String(formData.get("name") ?? ""), pin: String(formData.get("pin") ?? ""), role: String(formData.get("role") ?? "PUSTAKAWAN"), perms: formData.getAll("perms").map(String) });
  revalidatePath("/kelola/staf");
}
export async function delStaffAction(formData: FormData): Promise<void> {
  await adminGuard();
  await manageStaff({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/staf");
}

export async function saveThemeAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  const t = await getT();
  try {
    let raw: Record<string, unknown>;
    try { raw = JSON.parse(String(formData.get("json") ?? "{}")); } catch { return { error: t("Data tampilan tidak valid.") }; }
    const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | undefined => (list as readonly string[]).includes(String(v)) ? (v as T) : undefined;
    const rc = (raw.colors && typeof raw.colors === "object" ? raw.colors : {}) as Record<string, unknown>;
    const colors: Record<string, string> = {};
    for (const k of ["primary", "primaryDark", "accent", "bg", "surface"]) { const c = safeColor(rc[k]); if (c) colors[k] = c; }
    const current = await getConfig();
    const theme: ThemeConfig = {
      ...current.theme, // pertahankan carousel & pengaturan beranda
      name: String(raw.name ?? "").trim().slice(0, 80) || undefined,
      tagline: String(raw.tagline ?? "").trim().slice(0, 160) || undefined,
      logoUrl: safeUrl(raw.logoUrl),
      font: oneOf(raw.font, ["sans", "serif"] as const) ?? "sans",
      headingFont: oneOf(raw.headingFont, ["serif", "sans"] as const) ?? "serif",
      radius: oneOf(raw.radius, ["sharp", "soft", "round"] as const) ?? "soft",
      buttons: oneOf(raw.buttons, ["pill", "rounded", "square"] as const) ?? "pill",
      preset: oneOf(raw.preset, PRESET_KEYS),
      colors,
    };
    // pilihan struktur & gaya (huruf, header, hero, footer, navigasi, pengumuman) — dibersihkan seluruhnya di sini
    const design = cleanDesign({ font: theme.font, headingFont: theme.headingFont, design: raw.design as ThemeConfig["design"] });
    theme.design = design;
    theme.font = design.fontBody === "serif" ? "serif" : "sans";
    theme.headingFont = design.fontHeading === "sans" ? "sans" : "serif";
    await saveConfig({ theme, siteUrl: String(raw.siteUrl ?? "").trim() });
    revalidatePath("/", "layout");
    return { message: t("Tampilan tersimpan.") };
  } catch (e) { return { error: (e as Error).message }; }
}

// ---------- Pengaturan beranda (Admin saja) ----------
export async function saveHomeAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  const t = await getT();
  try {
    let raw: unknown;
    try { raw = JSON.parse(String(formData.get("json") ?? "{}")); } catch { return { error: t("Data beranda tidak valid.") }; }
    const home = cleanHome(raw);
    const current = await getConfig();
    await saveConfig({ theme: { ...current.theme, home } });
    revalidatePath("/", "layout");
    return { message: t("Pengaturan beranda tersimpan.") };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function saveCatalogConfigAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  // field standar: show/required dari checkbox
  const standard: CatalogConfig["standard"] = {};
  for (const key of formData.getAll("stdkey").map(String)) {
    standard[key as keyof CatalogConfig["standard"]] = {
      show: formData.get(`show_${key}`) === "on",
      required: formData.get(`req_${key}`) === "on",
    };
  }
  // field custom: baris paralel key[]/label[]/type[]/options[]
  const keys = formData.getAll("cf_key").map(String);
  const labels = formData.getAll("cf_label").map(String);
  const types = formData.getAll("cf_type").map(String);
  const opts = formData.getAll("cf_options").map(String);
  const customFields: CustomField[] = [];
  keys.forEach((k, i) => {
    const key = k.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    const label = (labels[i] ?? "").trim();
    if (!key || !label) return;
    const type = (["text", "number", "select"].includes(types[i]) ? types[i] : "text") as CustomField["type"];
    const field: CustomField = { key, label, type };
    if (type === "select") field.options = (opts[i] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    customFields.push(field);
  });
  const shelves = String(formData.get("shelves") ?? "")
    .split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  const labelLayout = formData.get("labelLayout") === "grid" ? "grid" : "qr";

  await saveConfig({ catalogConfig: { standard, customFields, shelves, labelLayout } });
  const prefix = String(formData.get("barcodePrefix") ?? "").trim();
  if (prefix) {
    try {
      await saveConfig({ barcodePrefix: prefix });
    } catch (e) {
      return { error: (e as Error).message };
    }
  }
  revalidatePath("/kelola/katalogisasi");
  return { message: "Pengaturan katalogisasi tersimpan." };
}

const BIBLIO_STR_FIELDS = [
  "subtitle", "sor", "isbn", "edition", "publisher", "pubPlace", "publishYear", "collation",
  "seriesTitle", "language", "gmd", "contentType", "mediaType", "carrierType", "frequency",
  "genre", "tags", "ddc", "classification", "callNumber", "description", "specDetail", "coverUrl",
];

function collectBiblio(formData: FormData): Record<string, unknown> {
  const title = String(formData.get("title") ?? "").trim();
  const biblio: Record<string, unknown> = { title };
  for (const k of BIBLIO_STR_FIELDS) {
    const v = String(formData.get(k) ?? "").trim();
    if (v) biblio[k] = v;
  }
  biblio.isLocalIndie = formData.get("isLocalIndie") === "on";
  // pengarang & subjek terstruktur (JSON dari komponen klien)
  const authorsJson = String(formData.get("authorsJson") ?? "").trim();
  const subjectsJson = String(formData.get("subjectsJson") ?? "").trim();
  if (authorsJson) { try { biblio.authors = JSON.parse(authorsJson); } catch {} }
  if (subjectsJson) { try { biblio.subjects = JSON.parse(subjectsJson); } catch {} }
  // field khas media (JSON) — disimpan apa adanya sebagai string
  const mediaDataJson = String(formData.get("mediaDataJson") ?? "").trim();
  if (mediaDataJson && mediaDataJson !== "{}") biblio.mediaData = mediaDataJson;
  // fallback teks bebas
  if (!biblio.authors) { const a = String(formData.get("authors") ?? "").trim(); if (a) biblio.authors = a; }
  if (!biblio.subjects) { const s = String(formData.get("subjects") ?? "").trim(); if (s) biblio.subjects = s; }
  return biblio;
}

export async function addBookAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  const biblio = collectBiblio(formData);
  if (!biblio.title) return { error: "Judul wajib diisi." };

  // field custom → item
  const customData: Record<string, string> = {};
  for (const k of formData.getAll("customkey").map(String)) {
    const v = String(formData.get(`custom_${k}`) ?? "").trim();
    if (v) customData[k] = v;
  }
  // eksemplar: opsi seragam (jumlah copies) + default item
  const copies = Math.min(50, Math.max(1, parseInt(String(formData.get("copies") ?? "1"), 10) || 1));
  const itemDefaults = {
    collectionTypeId: String(formData.get("collectionTypeId") ?? "") || undefined,
    locationId: String(formData.get("locationId") ?? "") || undefined,
    itemStatusId: String(formData.get("itemStatusId") ?? "") || undefined,
    shelfLocation: String(formData.get("shelfLocation") ?? "").trim() || undefined,
    source: Number(formData.get("source")) || 0,
    supplierId: String(formData.get("supplierId") ?? "") || undefined,
    price: String(formData.get("price") ?? "").trim() || undefined,
    priceCurrency: String(formData.get("priceCurrency") ?? "").trim() || undefined,
    callNumber: (biblio.callNumber as string) || undefined,
  };
  const items = Array.from({ length: copies }, () => ({ ...itemDefaults, customData: Object.keys(customData).length ? customData : undefined }));

  try {
    const res = await addBook({ biblioId: String(formData.get("biblioId") ?? "") || undefined, biblio, items });
    revalidatePath("/");
    revalidatePath("/kelola/koleksi");
    return { message: `Tersimpan! ${res.barcodes.length} eksemplar — barcode ${res.barcodes.join(", ")}.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function addFromSruAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  let rec: Record<string, unknown>;
  try { rec = JSON.parse(String(formData.get("record") ?? "{}")); } catch { return { error: "Data record rusak." }; }
  const title = String(rec.title ?? "").trim();
  if (!title) return { error: "Record tanpa judul." };
  const biblio: Record<string, unknown> = { title };
  for (const k of ["sor", "authors", "isbn", "edition", "publisher", "pubPlace", "collation", "seriesTitle", "classification", "subjects", "ddc"]) {
    const v = rec[k];
    if (typeof v === "string" && v.trim()) biblio[k] = v.trim();
  }
  if (typeof rec.publishYear === "number") biblio.publishYear = rec.publishYear;
  const lang = typeof rec.language === "string" ? rec.language.toLowerCase() : "";
  if (lang) biblio.language = lang === "eng" ? "en" : lang === "ind" ? "id" : lang.slice(0, 5);
  try {
    const res = await addBook({ biblio, items: [{}] });
    revalidatePath("/");
    revalidatePath("/kelola/koleksi");
    return { message: `Tersimpan! Barcode ${res.barcodes.join(", ")}.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function editBiblioAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  const id = String(formData.get("biblioId") ?? "");
  if (!id) return { error: "Biblio tak dikenal." };
  const biblio = collectBiblio(formData);
  if (!biblio.title) return { error: "Judul wajib diisi." };
  try {
    await editBiblio(id, biblio);
    revalidatePath("/");
    revalidatePath(`/kelola/koleksi/${id}`);
    return { message: "Metadata judul tersimpan." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// Isian-otomatis dari ISBN (dipanggil dari form katalog).
export async function isbnLookupAction(isbn: string) {
  await guard();
  try {
    const { meta, error } = await isbnLookup(isbn);
    if (error || !meta) return { error: error || "Tidak ditemukan." };
    return { meta };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// Typeahead autoritas (dipanggil dari komponen klien form).
export async function searchAuthoritiesAction(kind: string, q: string) {
  await guard("koleksi");
  if (q.trim().length < 2) return [] as { id: string; name: string; type?: string }[];
  try {
    const { results } = await searchAuthorities(kind, q.trim());
    return results;
  } catch {
    return [];
  }
}

// ---------- Impor MARC ----------
export async function importMarcAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Pilih berkas MARC (.mrc / .xml)." };
  const bytes = await file.arrayBuffer();
  const copies = Math.min(10, Math.max(1, parseInt(String(formData.get("copies") ?? "1"), 10) || 1));
  const collectionTypeId = String(formData.get("collectionTypeId") ?? "") || undefined;
  const locationId = String(formData.get("locationId") ?? "") || undefined;
  const preview = formData.get("preview") === "1";
  try {
    const res = await importMarc(bytes, { preview, copies, collectionTypeId, locationId });
    if (preview) {
      const sample = (res.sample ?? []).map((r) => `• ${r.title}${r.authors ? " — " + r.authors : ""}`).join("\n");
      return { message: `Pratinjau: ${res.count} judul terbaca.\n${sample}` };
    }
    revalidatePath("/");
    revalidatePath("/kelola/koleksi");
    return { message: `Impor selesai: ${res.imported} judul, ${res.copiesMade} eksemplar${res.failed ? `, ${res.failed} gagal` : ""}.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ---------- Impor CSV ----------
export async function importCsvAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Pilih berkas CSV." };
  const text = await file.text();
  const preview = formData.get("preview") === "1";
  try {
    const res = await importCsv(text, preview);
    if (preview) {
      const sample = (res.sample ?? []).map((r) => `• ${r.title}${r.authors ? " — " + r.authors : ""}`).join("\n");
      return { message: `Pratinjau: ${res.count} baris.\n${sample}` };
    }
    revalidatePath("/");
    revalidatePath("/kelola/koleksi");
    return { message: `Impor selesai: ${res.imported} judul, ${res.copiesMade} eksemplar${res.failed ? `, ${res.failed} gagal` : ""}.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ---------- Eksemplar ----------
export async function addCopiesAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  const biblioId = String(formData.get("biblioId") ?? "");
  if (!biblioId) return { error: "Judul tak dikenal." };
  try {
    const res = await manageItem({
      op: "add",
      biblioId,
      copies: Math.min(50, Math.max(1, parseInt(String(formData.get("copies") ?? "1"), 10) || 1)),
      collectionTypeId: String(formData.get("collectionTypeId") ?? "") || undefined,
      locationId: String(formData.get("locationId") ?? "") || undefined,
      itemStatusId: String(formData.get("itemStatusId") ?? "") || undefined,
      shelfLocation: String(formData.get("shelfLocation") ?? "").trim() || undefined,
    });
    revalidatePath(`/kelola/koleksi/${biblioId}`);
    return { message: `Ditambah ${res.barcodes?.length ?? 0} eksemplar: ${(res.barcodes ?? []).join(", ")}.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function updateItemAction(formData: FormData) {
  await guard("koleksi");
  const biblioId = String(formData.get("biblioId") ?? "");
  await manageItem({
    op: "update",
    id: String(formData.get("id") ?? ""),
    callNumber: String(formData.get("callNumber") ?? ""),
    inventoryCode: String(formData.get("inventoryCode") ?? ""),
    collectionTypeId: String(formData.get("collectionTypeId") ?? "") || null,
    locationId: String(formData.get("locationId") ?? "") || null,
    itemStatusId: String(formData.get("itemStatusId") ?? "") || null,
    shelfLocation: String(formData.get("shelfLocation") ?? ""),
    source: Number(formData.get("source")) || 0,
    supplierId: String(formData.get("supplierId") ?? "") || null,
    price: String(formData.get("price") ?? ""),
    priceCurrency: String(formData.get("priceCurrency") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  revalidatePath(`/kelola/koleksi/${biblioId}`);
}

export async function deleteItemAction(formData: FormData) {
  await guard("koleksi");
  const biblioId = String(formData.get("biblioId") ?? "");
  await manageItem({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath(`/kelola/koleksi/${biblioId}`);
}

// Edit massal eksemplar (dipanggil dari komponen klien daftar koleksi).
export async function batchItemsAction(ids: string[], change: { collectionTypeId?: string; locationId?: string; itemStatusId?: string; del?: boolean }) {
  await guard("koleksi");
  try {
    const r = await manageItem({ op: "batch", ids, ...change });
    revalidatePath("/kelola/koleksi");
    revalidatePath("/");
    return { ok: true, affected: (r as { affected?: number }).affected ?? 0 };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ---------- Serial / terbitan berkala ----------
export async function addSerialAction(formData: FormData) {
  await guard("koleksi");
  await manageSerial({ op: "add", title: String(formData.get("title") ?? ""), period: String(formData.get("period") ?? ""), dateStart: String(formData.get("dateStart") ?? ""), notes: String(formData.get("notes") ?? ""), frequencyDays: formData.get("frequencyDays"), graceDays: formData.get("graceDays") });
  revalidatePath("/kelola/serial");
}
export async function delSerialAction(formData: FormData) {
  await guard("koleksi");
  await manageSerial({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/serial");
}
export async function addIssueAction(formData: FormData) {
  await guard("koleksi");
  await manageSerial({ op: "addIssue", serialId: String(formData.get("serialId") ?? ""), seqNumber: String(formData.get("seqNumber") ?? ""), expectedDate: String(formData.get("expectedDate") ?? ""), received: formData.get("received") === "on" });
  revalidatePath("/kelola/serial");
}
export async function receiveIssueAction(formData: FormData) {
  await guard("koleksi");
  await manageSerial({ op: "receive", kardexId: String(formData.get("kardexId") ?? "") });
  revalidatePath("/kelola/serial");
}
export async function delIssueAction(formData: FormData) {
  await guard("koleksi");
  await manageSerial({ op: "delIssue", kardexId: String(formData.get("kardexId") ?? "") });
  revalidatePath("/kelola/serial");
}

// ---------- Stock-take ----------
export async function initStocktakeAction(formData: FormData) {
  await guard("koleksi");
  await manageStocktake({ op: "init", name: String(formData.get("name") ?? ""), filterLocationId: String(formData.get("filterLocationId") ?? ""), filterCollTypeId: String(formData.get("filterCollTypeId") ?? "") });
  revalidatePath("/kelola/stocktake");
}
export async function scanStocktakeAction(barcode: string) {
  await guard("koleksi");
  try { return { data: await manageStocktake({ op: "scan", barcode }) }; }
  catch (e) { return { error: (e as Error).message }; }
}
export async function finishStocktakeAction() {
  await guard("koleksi");
  await manageStocktake({ op: "finish" });
  revalidatePath("/kelola/stocktake");
}
export async function cancelStocktakeAction() {
  await guard("koleksi");
  await manageStocktake({ op: "cancel" });
  revalidatePath("/kelola/stocktake");
}

// Moderasi ulasan (hapus)
export async function deleteReviewAction(formData: FormData) {
  await guard();
  await deleteReview(String(formData.get("id") ?? ""));
  revalidatePath(`/kelola/koleksi/${String(formData.get("biblioId") ?? "")}`);
}

// ---------- Permintaan buku (wishlist) — kelola ----------
export async function setRequestStatusAction(formData: FormData) {
  await guard();
  await manageRequest({ op: "status", id: String(formData.get("id") ?? ""), status: String(formData.get("status") ?? "") });
  revalidatePath("/kelola/permintaan");
}
export async function deleteRequestAction(formData: FormData) {
  await guard();
  await manageRequest({ op: "delete", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/permintaan");
}

// Master generik (tipe koleksi, lokasi, status eksemplar, pemasok)
export async function manageMasterAction(formData: FormData) {
  await adminGuard();
  await manageMasters({
    type: String(formData.get("type") ?? "collectionType"),
    op: String(formData.get("op") ?? "add"),
    name: String(formData.get("name") ?? ""),
    id: String(formData.get("id") ?? "") || undefined,
    noLoan: formData.get("noLoan") === "on",
  });
  revalidatePath("/kelola/katalogisasi");
}

// ---------- Sirkulasi (dipanggil dari komponen klien) ----------
export async function searchMembersSite(q: string) {
  await guard("sirkulasi");
  try {
    const { members } = await searchMembers(q);
    return { members };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
export async function loadSessionSite(memberId: string) {
  await guard("sirkulasi");
  try {
    return { session: await getMemberSession(memberId) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
export async function checkoutSite(memberId: string, barcode: string, override = false, onsite = false) {
  await guard("sirkulasi");
  return circulate({ action: "checkout", memberId, barcode, override, onsite });
}
// Tarik kembali: persingkat jatuh tempo pinjaman aktif (maks. 14 hari dari sekarang) & beri tahu peminjam.
export async function recallSite(loanId: string, days = 3) {
  await guard("sirkulasi");
  return circulate({ action: "recall", loanId, days });
}
export async function guestCheckoutSite(guestName: string, barcode: string) {
  await guard("sirkulasi");
  return circulate({ action: "checkout", guestName, barcode });
}
export async function refundSite(memberId: string) {
  await guard("sirkulasi");
  return circulate({ action: "refund", memberId });
}
export async function moveItemAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  const itemId = String(formData.get("id") ?? "");
  const fromBiblio = String(formData.get("biblioId") ?? "");
  let target = String(formData.get("target") ?? "").trim();
  if (!target) return { error: "Isi ID judul tujuan atau ISBN-nya." };
  try {
    // ISBN → cari judul di katalog perpus ini; selain itu anggap ID judul (dari URL halaman kelola judul)
    if (/^[0-9Xx-]{10,17}$/.test(target)) {
      const clean = target.replace(/-/g, "").toUpperCase();
      const hit = (await listCatalog(clean, 5, 0)).items.find((i) => (i.biblio.isbn ?? "").replace(/-/g, "").toUpperCase() === clean);
      if (!hit) return { error: "ISBN itu belum ada di katalog perpus ini — gunakan ID judul." };
      target = hit.biblio.id;
    }
    const r = await manageItem({ op: "move", id: itemId, biblioId: target });
    if (r.error) return { error: r.error };
    revalidatePath(`/kelola/koleksi/${fromBiblio}`);
    revalidatePath("/kelola/koleksi");
    return { message: `Eksemplar dipindah ke “${(r as { title?: string }).title ?? "judul tujuan"}”.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
export async function waiveFineSite(memberId: string, amount?: number, description?: string) {
  await guard("sirkulasi");
  return circulate({ action: "waiveFine", memberId, amount, description });
}
export async function markLostSite(barcode: string, amount?: number) {
  await guard("sirkulasi");
  const r = await circulate({ action: "markLost", barcode, amount });
  revalidatePath("/kelola/laporan");
  return r;
}
export async function holdOpSite(op: "prioritize-up" | "prioritize-down" | "extend" | "cancel" | "expire", reserveId?: string) {
  await guard("sirkulasi");
  const r = await circulate(
    op === "prioritize-up" ? { action: "prioritizeReserve", reserveId, direction: "up" }
    : op === "prioritize-down" ? { action: "prioritizeReserve", reserveId, direction: "down" }
    : op === "extend" ? { action: "extendHold", reserveId }
    : op === "cancel" ? { action: "cancelReserve", reserveId }
    : { action: "expireHolds" },
  );
  revalidatePath("/kelola/hold");
  return r;
}
export async function savePolicyAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  try {
    const keys = formData.getAll("fieldKey").map(String);
    const labels = formData.getAll("fieldLabel").map(String);
    const types = formData.getAll("fieldType").map(String);
    const opts = formData.getAll("fieldOptions").map(String);
    const memberFields = keys.map((k, i) => ({
      key: k.trim(), label: (labels[i] ?? "").trim(), type: types[i] || "text",
      options: (opts[i] ?? "").split(",").map((o) => o.trim()).filter(Boolean),
    })).filter((f) => f.key && f.label);
    await saveConfig({
      policy: {
        holdPickupDays: formData.get("holdPickupDays"), autoBlockOverdueDays: formData.get("autoBlockOverdueDays"),
        autoBlockFineLimit: formData.get("autoBlockFineLimit"), lostFeeDefault: formData.get("lostFeeDefault"),
        finesEnabled: formData.get("finesEnabled") === "on", xbLend: formData.get("xbLend") === "on", xbLoanDays: formData.get("xbLoanDays"), memberFields,
        templates: { ready: formData.get("tplReady"), dueToday: formData.get("tplDueToday"), overdue: formData.get("tplOverdue") },
      },
    });
    revalidatePath("/kelola", "layout");
    return { message: "Kebijakan tersimpan." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
export async function returnSite(barcode: string) {
  await guard("sirkulasi");
  return circulate({ action: "return", barcode });
}
export async function renewSite(loanId: string) {
  await guard("sirkulasi");
  return circulate({ action: "renew", loanId });
}
export async function reserveSite(memberId: string, biblioId: string) {
  await guard("sirkulasi");
  return circulate({ action: "reserve", memberId, biblioId });
}
export async function cancelReserveSite(reserveId: string) {
  await guard("sirkulasi");
  return circulate({ action: "cancelReserve", reserveId });
}
export async function payFineSite(memberId: string, amount: number, description?: string) {
  await guard("sirkulasi");
  return circulate({ action: "payFine", memberId, amount, description });
}

// ---------- Anggota ----------
export async function saveMemberAction(_prev: State, formData: FormData): Promise<State> {
  await guard("anggota");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Nama wajib diisi." };
  try {
    const res = await manageMember({
      op: String(formData.get("id") ? "update" : "add"),
      id: String(formData.get("id") ?? "") || undefined,
      memberCode: String(formData.get("memberCode") ?? "").trim() || undefined,
      name,
      gender: String(formData.get("gender") ?? "") || undefined,
      birthDate: String(formData.get("birthDate") ?? "") || undefined,
      memberTypeId: String(formData.get("memberTypeId") ?? "") || undefined,
      address: String(formData.get("address") ?? "").trim() || undefined,
      email: String(formData.get("email") ?? "").trim() || undefined,
      phone: String(formData.get("phone") ?? "").trim() || undefined,
      institution: String(formData.get("institution") ?? "").trim() || undefined,
      notes: String(formData.get("notes") ?? "").trim() || undefined,
      expireDate: String(formData.get("expireDate") ?? "") || undefined,
      pin: String(formData.get("pin") ?? "").trim() || undefined,
      isPending: formData.get("isPending") === "on",
      // sengaja dikirim walau kosong → bisa menghapus pesan/blokir
      staffAlert: String(formData.get("staffAlert") ?? "").trim(),
      blockedUntil: String(formData.get("blockedUntil") ?? ""),
      blockReason: String(formData.get("blockReason") ?? "").trim(),
      customData: Object.fromEntries(
        [...formData.entries()].filter(([k]) => k.startsWith("cf_")).map(([k, v]) => [k.slice(3), String(v)]),
      ),
    });
    if (res.error) return { error: res.error };
    revalidatePath("/kelola/anggota");
    return { message: `Anggota tersimpan${res.memberCode ? ` — nomor ${res.memberCode}` : ""}.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
export async function deleteMemberAction(formData: FormData) {
  await guard("anggota");
  await manageMember({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/anggota");
}
export async function saveMemberTypeAction(formData: FormData) {
  await guard("anggota");
  await manageMemberType({
    op: String(formData.get("id") ? "update" : "add"),
    id: String(formData.get("id") ?? "") || undefined,
    name: String(formData.get("name") ?? ""),
    loanLimit: formData.get("loanLimit"), loanDays: formData.get("loanDays"), memberDays: formData.get("memberDays"),
    reborrowLimit: formData.get("reborrowLimit"), finePerDay: formData.get("finePerDay"), graceDays: formData.get("graceDays"),
    reserveEnabled: formData.get("reserveEnabled") === "on", reserveLimit: formData.get("reserveLimit"),
  });
  revalidatePath("/kelola/anggota/tipe");
}
export async function deleteMemberTypeAction(formData: FormData) {
  await guard("anggota");
  await manageMemberType({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/anggota/tipe");
}

// ---------- Hari libur ----------
export async function saveHolidayAction(formData: FormData) {
  await guard();
  await manageHoliday({
    op: "add",
    date: String(formData.get("date") ?? ""),
    weekday: String(formData.get("weekday") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
  revalidatePath("/kelola/aturan");
}
export async function deleteHolidayAction(formData: FormData) {
  await guard();
  await manageHoliday({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/aturan");
}

// ---------- Aturan pinjam ----------
export async function saveLoanRuleAction(formData: FormData) {
  await guard();
  await manageLoanRule({
    op: "add",
    membershipTypeId: String(formData.get("membershipTypeId") ?? "") || undefined,
    collectionTypeId: String(formData.get("collectionTypeId") ?? "") || undefined,
    maxLoans: formData.get("maxLoans"), loanDays: formData.get("loanDays"), maxRenewals: formData.get("maxRenewals"),
    finePerDay: formData.get("finePerDay"), graceDays: formData.get("graceDays"),
  });
  revalidatePath("/kelola/aturan");
}
export async function deleteLoanRuleAction(formData: FormData) {
  await guard();
  await manageLoanRule({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/aturan");
}

export async function addCollectionTypeAction(formData: FormData) {
  await adminGuard();
  await manageMasters({ op: "add", name: String(formData.get("name") ?? "") });
  revalidatePath("/kelola/katalogisasi");
}
export async function delCollectionTypeAction(formData: FormData) {
  await adminGuard();
  await manageMasters({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/katalogisasi");
}


// ---------- Serial: prediksi & klaim ----------
export async function predictIssuesAction(formData: FormData) {
  await guard("koleksi");
  await manageSerial({ op: "predict", serialId: String(formData.get("serialId") ?? ""), count: Number(formData.get("count")) || 6 });
  revalidatePath("/kelola/serial");
}
export async function claimIssueAction(formData: FormData) {
  await guard("koleksi");
  await manageSerial({ op: "claim", kardexId: String(formData.get("kardexId") ?? "") });
  revalidatePath("/kelola/serial");
}

// ---------- Staf: izin modul ----------
export async function setStaffPermsAction(formData: FormData): Promise<void> {
  await adminGuard();
  await manageStaff({ op: "setPerms", id: String(formData.get("id") ?? ""), perms: formData.getAll("perms").map(String) });
  revalidatePath("/kelola/staf");
}

// ---------- PDP: hapus/anonimkan anggota ----------
export async function eraseMemberAction(_prev: State, formData: FormData): Promise<State> {
  await guard("anggota");
  try {
    const r = await manageMember({ op: "erase", id: String(formData.get("id") ?? ""), force: formData.get("force") === "on" });
    if (r.error) return { error: r.error };
    revalidatePath("/kelola/anggota");
    return { message: "Data pribadi anggota sudah dihapus (anonim)." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ---------- Akuisisi ----------
const fail = (e: unknown): State => ({ error: (e as Error).message });
export async function saveFundAction(formData: FormData): Promise<void> {
  await guard("akuisisi");
  await acquire({ op: "fundSave", id: String(formData.get("id") ?? "") || undefined, name: formData.get("name"), fiscalYear: formData.get("fiscalYear"), amount: formData.get("amount") });
  revalidatePath("/kelola/akuisisi");
}
export async function delFundAction(formData: FormData): Promise<void> {
  await guard("akuisisi");
  await acquire({ op: "fundDel", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/akuisisi");
}
export async function createOrderAction(formData: FormData): Promise<void> {
  await guard("akuisisi");
  await acquire({ op: "orderCreate", supplierId: String(formData.get("supplierId") ?? "") || undefined, notes: formData.get("notes") });
  revalidatePath("/kelola/akuisisi");
}
export async function addLineAction(_prev: State, formData: FormData): Promise<State> {
  await guard("akuisisi");
  try {
    const r = await acquire({
      op: "lineAdd", orderId: formData.get("orderId"), title: formData.get("title"), authors: formData.get("authors"), isbn: formData.get("isbn"),
      publisher: formData.get("publisher"), quantity: formData.get("quantity"), unitPrice: formData.get("unitPrice"), fundId: String(formData.get("fundId") ?? "") || undefined,
    });
    if (r.error) return { error: r.error };
    revalidatePath(`/kelola/akuisisi/${formData.get("orderId")}`);
    return { message: "Baris ditambahkan." };
  } catch (e) { return fail(e); }
}
export async function lineFromRequestAction(formData: FormData): Promise<void> {
  await guard("akuisisi");
  await acquire({ op: "lineFromRequest", orderId: formData.get("orderId"), requestId: formData.get("requestId"), quantity: 1, unitPrice: formData.get("unitPrice"), fundId: String(formData.get("fundId") ?? "") || undefined });
  revalidatePath(`/kelola/akuisisi/${formData.get("orderId")}`);
}
export async function delLineAction(formData: FormData): Promise<void> {
  await guard("akuisisi");
  await acquire({ op: "lineDel", lineId: formData.get("lineId") });
  revalidatePath(`/kelola/akuisisi/${formData.get("orderId")}`);
}
export async function placeOrderAction(_prev: State, formData: FormData): Promise<State> {
  await guard("akuisisi");
  try {
    const r = await acquire({ op: "orderPlace", orderId: formData.get("orderId"), force: formData.get("force") === "on" });
    if (r.error) return { error: r.error };
    revalidatePath(`/kelola/akuisisi/${formData.get("orderId")}`);
    revalidatePath("/kelola/akuisisi");
    return { message: "Pesanan dikirim ke pemasok." };
  } catch (e) { return fail(e); }
}
export async function cancelOrderAction(formData: FormData): Promise<void> {
  await guard("akuisisi");
  await acquire({ op: "orderCancel", orderId: formData.get("orderId") });
  revalidatePath("/kelola/akuisisi");
  revalidatePath(`/kelola/akuisisi/${formData.get("orderId")}`);
}
export async function receiveLineAction(_prev: State, formData: FormData): Promise<State> {
  await guard("akuisisi");
  try {
    const r = await acquire({ op: "receive", lineId: formData.get("lineId"), qty: formData.get("qty"), invoiceNo: formData.get("invoiceNo"), collectionTypeId: String(formData.get("collectionTypeId") ?? "") || undefined, locationId: String(formData.get("locationId") ?? "") || undefined });
    if (r.error) return { error: r.error };
    revalidatePath(`/kelola/akuisisi/${formData.get("orderId")}`);
    revalidatePath("/kelola/koleksi");
    return { message: `Diterima — barcode ${r.barcodes?.join(", ")}.` };
  } catch (e) { return fail(e); }
}
export async function addInvoiceAction(_prev: State, formData: FormData): Promise<State> {
  await guard("akuisisi");
  try {
    const r = await acquire({ op: "invoiceAdd", orderId: String(formData.get("orderId") ?? "") || undefined, number: formData.get("number"), total: formData.get("total"), invoiceDate: formData.get("invoiceDate") });
    if (r.error) return { error: r.error };
    revalidatePath("/kelola/akuisisi");
    if (formData.get("orderId")) revalidatePath(`/kelola/akuisisi/${formData.get("orderId")}`);
    return { message: "Faktur dicatat." };
  } catch (e) { return fail(e); }
}
export async function payInvoiceAction(formData: FormData): Promise<void> {
  await guard("akuisisi");
  await acquire({ op: "invoicePay", id: formData.get("id"), paid: formData.get("paid") !== "0" });
  revalidatePath("/kelola/akuisisi");
}

// ---------- Carousel beranda (Admin saja) ----------
export async function saveCarouselAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  const t = await getT();
  try {
    let raw: unknown;
    try { raw = JSON.parse(String(formData.get("json") ?? "{}")); } catch { return { error: t("Data carousel tidak valid.") }; }
    const carousel = cleanCarousel(raw);
    const current = await getConfig();
    await saveConfig({ theme: { ...current.theme, carousel } });
    revalidatePath("/", "layout");
    return { message: t("Carousel tersimpan ({n} slide).", { n: carousel.slides.length }) };
  } catch (e) { return { error: (e as Error).message }; }
}
export async function searchBooksAction(q: string): Promise<{ id: string; title: string; authors: string; coverUrl: string | null }[]> {
  await adminGuard();
  const { items } = await listCatalog(q, 30, 0);
  const seen = new Set<string>();
  const out: { id: string; title: string; authors: string; coverUrl: string | null }[] = [];
  for (const it of items) {
    if (seen.has(it.biblio.id)) continue;
    seen.add(it.biblio.id);
    out.push({ id: it.biblio.id, title: it.biblio.title, authors: it.biblio.authors, coverUrl: it.biblio.coverUrl });
    if (out.length >= 10) break;
  }
  return out;
}

// ---------- Pinjam antar-perpustakaan ----------
export async function xbRequestAction(_prev: State, formData: FormData): Promise<State> {
  await guard("sirkulasi");
  const t = await getT();
  try {
    const code = String(formData.get("memberCode") ?? "").trim();
    const { members } = await searchMembers(code);
    const m = members.find((x) => x.memberCode.toLowerCase() === code.toLowerCase());
    if (!m) return { error: t("Nomor anggota \"{code}\" tidak ditemukan.", { code }) };
    const r = await interloanCall({ action: "request", biblioId: formData.get("biblioId"), ownerLibraryId: formData.get("ownerLibraryId"), memberId: m.id, note: formData.get("note") });
    revalidatePath("/kelola/antarperpus");
    return r.error ? { error: r.error } : { message: t("Permintaan untuk {name} terkirim.", { name: m.name }) };
  } catch (e) { return { error: (e as Error).message }; }
}
const XB_ACTIONS = ["cancel", "receive", "handover", "memberReturn", "shipBack", "approve", "reject", "ship", "receiveBack"];
export async function xbStepAction(_prev: State, formData: FormData): Promise<State> {
  await guard("sirkulasi");
  const t = await getT();
  try {
    const action = String(formData.get("action") ?? "");
    if (!XB_ACTIONS.includes(action)) return { error: t("Aksi tidak dikenal.") };
    const r = await interloanCall({ action, id: formData.get("id"), days: formData.get("days") || undefined, ownerNote: formData.get("ownerNote") || undefined });
    revalidatePath("/kelola/antarperpus");
    if (r.error) return { error: r.error };
    if (action === "approve") return { message: t("Disetujui. Ambil eksemplar {barcode}{call} dari rak.", { barcode: r.barcode ?? "", call: r.callNumber ? ` (${r.callNumber})` : "" }) };
    if (action === "receiveBack" && r.holdFor) return { message: t("Diterima. Ada pemesan menunggu: {member}{phone}.", { member: r.holdFor.member, phone: r.holdFor.phone ? ` (${r.holdFor.phone})` : "" }) };
    return { message: t("Tersimpan.") };
  } catch (e) { return { error: (e as Error).message }; }
}

// ---------- Rak kurasi ----------
export async function saveShelfAction(_prev: State, formData: FormData): Promise<State> {
  await guard("rak");
  try {
    const r = await manageShelf({ op: "save", id: String(formData.get("id") ?? "") || undefined, title: formData.get("title"), description: formData.get("description"), isPublic: formData.get("isPublic") === "on" });
    if (r.error) return { error: r.error };
    revalidatePath("/kelola/rak");
    return { message: "Rak tersimpan." };
  } catch (e) { return fail(e); }
}
export async function delShelfAction(formData: FormData): Promise<void> {
  await guard("rak");
  await manageShelf({ op: "del", id: formData.get("id") });
  revalidatePath("/kelola/rak");
}
export async function addToShelfAction(formData: FormData): Promise<void> {
  await guard("rak");
  await manageShelf({ op: "add", shelfId: formData.get("shelfId"), biblioId: formData.get("biblioId"), note: formData.get("note") });
  revalidatePath(`/kelola/rak/${formData.get("shelfId")}`);
}
export async function removeFromShelfAction(formData: FormData): Promise<void> {
  await guard("rak");
  await manageShelf({ op: "remove", shelfId: formData.get("shelfId"), biblioId: formData.get("biblioId") });
  revalidatePath(`/kelola/rak/${formData.get("shelfId")}`);
}

// ---------- Halaman buatan perpus (Admin saja) ----------
export async function savePagesAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  const t = await getT();
  try {
    let raw: unknown;
    try { raw = JSON.parse(String(formData.get("json") ?? "[]")); } catch { return { error: t("Data halaman tidak valid.") }; }
    const pages = cleanPages(raw);
    const current = await getConfig();
    await saveConfig({ theme: { ...current.theme, pages } });
    revalidatePath("/", "layout");
    return { message: t("Halaman tersimpan.") };
  } catch (e) { return { error: (e as Error).message }; }
}

// ---------- Moderasi ulasan ----------
export async function moderateReviewAction(formData: FormData): Promise<void> {
  await guard("koleksi");
  const op = String(formData.get("op") ?? "");
  if (op !== "hide" && op !== "show" && op !== "delete") return;
  await moderateReview(op, String(formData.get("id") ?? ""));
  revalidatePath("/kelola/ulasan");
}

// ---------- Anggota kedaluwarsa massal ----------
export async function bulkMemberAction(_prev: State, formData: FormData): Promise<State> {
  await guard("anggota");
  const op = String(formData.get("op") ?? "");
  if (op !== "bulk-extend" && op !== "bulk-clean") return { error: "Aksi tidak dikenal." };
  const memberTypeId = String(formData.get("memberTypeId") ?? "") || undefined;
  const r = await bulkMembers(op === "bulk-extend"
    ? { op, months: Number(formData.get("months")), memberTypeId }
    : { op, days: Number(formData.get("days")), memberTypeId });
  if (r.error) return { error: r.error };
  revalidatePath("/kelola/anggota");
  return { message: op === "bulk-extend" ? `${r.count} anggota diperpanjang.` : `${r.count} anggota disingkirkan${r.skipped ? ` (${r.skipped} dilewati: masih ada pinjaman/denda)` : ""}.` };
}

// ---------- Pemeliharaan otoritas ----------
export async function purgeOrphansAction(_prev: State, _fd: FormData): Promise<State> {
  await guard("koleksi");
  const r = await purgeOrphans();
  revalidatePath("/kelola/otoritas");
  return { message: `Dibersihkan: ${r.authors} pengarang, ${r.topics} subjek, ${r.publishers} penerbit, ${r.places} tempat terbit.` };
}

export async function mergeMemberAction(_prev: State, formData: FormData): Promise<State> {
  await guard("anggota");
  const intoCode = String(formData.get("intoCode") ?? "").trim();
  if (!intoCode) return { error: "Isi kode anggota tujuan." };
  try {
    const r = await manageMember({ op: "merge", id: String(formData.get("id") ?? ""), intoCode });
    if (r.error) return { error: r.error };
    revalidatePath("/kelola/anggota");
    return { message: "Digabung. Anggota ini sudah disingkirkan; riwayatnya pindah ke anggota tujuan." };
  } catch (e) { return { error: (e as Error).message }; }
}

// ---------- Gateway WhatsApp milik perpus ----------
export async function saveWaAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  try {
    if (formData.get("clear") === "on") {
      await saveConfig({ wa: { clear: true } });
      revalidatePath("/kelola", "layout");
      return { message: "Gateway WhatsApp dihapus. Pengingat otomatis dimatikan." };
    }
    await saveConfig({ wa: { provider: String(formData.get("provider") ?? "fonnte"), token: String(formData.get("token") ?? ""), url: String(formData.get("url") ?? "") } });
    revalidatePath("/kelola", "layout");
    return { message: "Tersimpan. Kirim pesan uji untuk memastikan token benar." };
  } catch (e) { return { error: (e as Error).message }; }
}
export async function testWaAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  try {
    const r = await waTest(String(formData.get("phone") ?? ""));
    return r.error ? { error: r.error } : { message: "Pesan uji terkirim ke nomor itu ✅" };
  } catch (e) { return { error: (e as Error).message }; }
}

// ---------- Klasifikasi lokal ----------
export async function saveLocalClassAction(_prev: State, formData: FormData): Promise<State> {
  await guard("koleksi");
  const f = (k: string) => String(formData.get(k) ?? "");
  try { await manageLocalClass({ op: "save", id: f("id"), code: f("code"), name: f("name"), ddc: f("ddc") }); }
  catch (e) { return { error: (e as Error).message }; }
  revalidatePath("/kelola/klasifikasi");
  return { message: (await getT())("Tersimpan.") };
}

export async function delLocalClassAction(formData: FormData): Promise<void> {
  await guard("koleksi");
  await manageLocalClass({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/klasifikasi");
}

export async function autoClassAction(_prev: State): Promise<State> {
  await guard("koleksi");
  const t = await getT();
  try {
    const r = await manageLocalClass({ op: "auto" });
    revalidatePath("/kelola/klasifikasi");
    return { message: t("{n} judul diberi kelas lokal.", { n: r.assigned ?? 0 }) };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function assignClassAction(formData: FormData): Promise<void> {
  await guard("koleksi");
  const biblioId = String(formData.get("biblioId") ?? "");
  await manageLocalClass({ op: "assign", biblioId, classId: String(formData.get("classId") ?? "") });
  revalidatePath(`/buku/${biblioId}`);
}

// ---------- Agenda ----------
export async function saveEventAction(_prev: State, formData: FormData): Promise<State> {
  await adminGuard();
  const body = Object.fromEntries(["title", "startsAt", "endsAt", "location", "description", "url"].map((k) => [k, String(formData.get(k) ?? "")]));
  try { await manageEvent(body); } catch (e) { return { error: (e as Error).message }; }
  revalidatePath("/kelola/agenda");
  revalidatePath("/");
  return { message: (await getT())("Tersimpan.") };
}

export async function delEventAction(formData: FormData): Promise<void> {
  await adminGuard();
  await manageEvent({ op: "del", id: String(formData.get("id") ?? "") });
  revalidatePath("/kelola/agenda");
  revalidatePath("/");
}
