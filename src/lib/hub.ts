import "server-only";
import { cache } from "react";
import { withDefaultLook } from "./design";

// Klien hub (pemusat database lib.literasibandung.id). Situs perpus ini hanya
// klien API — semua data hidup di hub. Kunci API rahasia (server-side saja).
const HUB = process.env.HUB_API || "http://localhost:3214";
const KEY = process.env.LIBRARY_KEY || "";

async function hub<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${HUB}/api/lib${path}`, {
    ...init,
    headers: {
      "x-library-key": KEY,
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Hub error ${res.status}`);
  return data as T;
}

export type ApiConfig = {
  library: { id: string; slug: string; name: string; category: string; kecamatan: string | null; barcodePrefix: string; siteUrl?: string | null };
  theme: import("./types").ThemeConfig;
  catalogConfig: import("./types").CatalogConfig;
  policy?: LibraryPolicy;
};

export type MemberField = { key: string; label: string; type: "text" | "number" | "date" | "select"; options?: string[] };
export type LibraryPolicy = {
  holdPickupDays: number; autoBlockOverdueDays: number; autoBlockFineLimit: number;
  lostFeeDefault: number; finesEnabled: boolean; xbLend: boolean; xbLoanDays: number; memberFields: MemberField[];
  templates: { ready: string; dueToday: string; overdue: string };
  wa?: { configured: boolean; provider: "fonnte" | "webhook"; url: string };
};

export type CatalogItem = {
  id: string;
  barcode: string;
  status: string;
  callNumber: string | null;
  shelfLocation: string | null;
  location: string | null;
  itemStatus: string | null;
  collectionType: string | null;
  customData: Record<string, string> | null;
  biblio: {
    id: string; title: string; subtitle: string | null; authors: string; isbn: string | null;
    edition: string | null; publisher: string | null; pubPlace: string | null; publishYear: number | null;
    collation: string | null; seriesTitle: string | null; language: string; genre: string | null;
    subjects: string | null; classification: string | null; callNumber: string | null; gmd: string;
    contentType: string | null; mediaType: string | null; carrierType: string | null;
    coverUrl: string | null; description: string | null; isLocalIndie: boolean;
  };
};

export type MastersData = {
  collectionTypes: { id: string; name: string; isDefault?: boolean }[];
  locations: { id: string; name: string }[];
  itemStatuses: { id: string; name: string; noLoan?: boolean; isDefault?: boolean }[];
  suppliers: { id: string; name: string }[];
  genres: string[];
  gmds: string[];
};

export type BiblioDetail = {
  localClass?: { id: string; code: string; name: string } | null;
  biblio: {
    id: string; title: string; subtitle: string | null; sor: string | null; authors: string;
    isbn: string | null; edition: string | null; publisher: string | null; pubPlace: string | null;
    publishYear: number | null; collation: string | null; seriesTitle: string | null; language: string;
    gmd: string; contentType: string | null; mediaType: string | null; carrierType: string | null;
    frequency: string | null; genre: string | null; tags: string | null; mediaData: string | null; subjects: string | null; ddc: string | null;
    classification: string | null; callNumber: string | null; description: string | null;
    specDetail: string | null; coverUrl: string | null; isLocalIndie: boolean;
    authorList: { name: string; type: string; role: number; level: number }[];
    topicList: { name: string; type: string; level: number }[];
    attachments: { title: string; url: string | null; placement: string }[];
  };
  meta: { opacHide: boolean; promoted: boolean; labels: unknown } | null;
  items: { id: string; barcode: string; callNumber: string | null; status: string; collectionType: string | null; location: string | null; itemStatus: string | null; shelfLocation: string | null }[];
  availability: { total: number; available: number };
  reviews: { avg: number | null; count: number; list: { id: string; name: string; rating: number | null; body: string; createdAt: string }[] };
};

export const addReview = (body: { biblioId: string; memberId: string; rating?: number | null; body?: string }) =>
  hub<{ ok?: boolean; error?: string }>("/reviews", { method: "POST", body: JSON.stringify(body) });
export const deleteReview = (id: string) =>
  hub<{ ok?: boolean }>("/reviews", { method: "POST", body: JSON.stringify({ op: "delete", id }) });

export async function importCsv(text: string, preview: boolean) {
  const res = await fetch(`${HUB}/api/lib/import/csv?preview=${preview ? "1" : "0"}`, {
    method: "POST", headers: { "x-library-key": KEY, "content-type": "text/csv" }, body: text, cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Hub error ${res.status}`);
  return data as { count?: number; sample?: { title: string; authors: string; isbn: string }[]; ok?: boolean; imported?: number; copiesMade?: number; failed?: number };
}

export async function exportCsv(): Promise<string> {
  const res = await fetch(`${HUB}/api/lib/export/csv`, { headers: { "x-library-key": KEY }, cache: "no-store" });
  if (!res.ok) throw new Error(`Hub error ${res.status}`);
  return res.text();
}

export type ItemRow = {
  id: string; barcode: string; callNumber: string | null; inventoryCode: string | null; status: string;
  collectionTypeId: string | null; collectionType: string | null; locationId: string | null; location: string | null;
  itemStatusId: string | null; itemStatus: string | null; shelfLocation: string | null; source: number;
  supplierId: string | null; supplier: string | null; orderNo: string | null; invoice: string | null;
  price: number | null; priceCurrency: string | null; receivedDate: string | null; notes: string | null;
};

// cache() = satu panggilan per permintaan, dipakai bersama oleh layout, metadata, dan halaman.
export const getConfig = cache(async () => {
  const raw = await hub<ApiConfig>("/config");
  const cfg = { ...raw, theme: withDefaultLook(raw.theme) };
  // Hanya untuk pengembangan lokal: cookie `__theme` (JSON) menimpa tema agar variasi desain bisa dicoba
  // tanpa menyimpan apa pun ke hub. Tidak aktif di produksi.
  if (process.env.NODE_ENV === "development") {
    try {
      const { cookies } = await import("next/headers");
      const raw = (await cookies()).get("__theme")?.value;
      if (raw) return { ...cfg, theme: { ...cfg.theme, ...JSON.parse(decodeURIComponent(raw)) } };
    } catch { /* abaikan */ }
  }
  return cfg;
});
export const saveConfig = (body: unknown) => hub("/config", { method: "PUT", body: JSON.stringify(body) });

export const listCatalog = (q?: string, take = 24, skip = 0) =>
  hub<{ total: number; items: CatalogItem[] }>(`/catalog?q=${encodeURIComponent(q ?? "")}&take=${take}&skip=${skip}`);

export const addBook = (body: unknown) =>
  hub<{ ok: boolean; biblioId: string; barcodes: string[] }>("/catalog", { method: "POST", body: JSON.stringify(body) });

export type OpacTitle = {
  id: string; title: string; authors: string; publisher: string | null; publishYear: number | null;
  gmd: string; tags: string | null; coverUrl: string | null; isLocalIndie: boolean; totalCopies: number; availableCopies: number;
};
export const opacSearch = (params: Record<string, string | undefined>, take = 24, skip = 0) => {
  const qs = new URLSearchParams({ take: String(take), skip: String(skip) });
  for (const [k, v] of Object.entries(params)) if (v && v.trim()) qs.set(k, v.trim());
  return hub<{ total: number; titles: OpacTitle[] }>(`/opac?${qs.toString()}`);
};

export type IsbnMeta = {
  title?: string; subtitle?: string; authors?: string; publisher?: string; pubPlace?: string;
  publishYear?: number; isbn?: string; coverUrl?: string; description?: string; subjects?: string; collation?: string; source?: string;
};
export const isbnLookup = (isbn: string) => hub<{ meta?: IsbnMeta; error?: string }>(`/isbn-lookup?isbn=${encodeURIComponent(isbn)}`);

export const getBiblioDetail = (id: string) => hub<BiblioDetail>(`/catalog/${id}`);
export const editBiblio = (id: string, body: unknown) =>
  hub<{ ok: boolean }>(`/catalog/${id}`, { method: "PUT", body: JSON.stringify(body) });

// Klasifikasi lokal perpus (klasifikasi pusat = DDC pada biblio bersama)
export type LocalClass = { id: string; code: string; name: string; ddc: string | null; count: number };
export const getLocalClasses = () => hub<{ classes: LocalClass[] }>("/local-classes");
export const manageLocalClass = (body: unknown) => hub<{ classes?: LocalClass[]; assigned?: number; ok?: boolean }>("/local-classes", { method: "POST", body: JSON.stringify(body) });
export type LibEvent = { id: string; title: string; description: string | null; location: string | null; startsAt: string; endsAt: string | null; url: string | null; isPublished: boolean };
export const getEvents = (all = false) => hub<{ events: LibEvent[] }>(`/events${all ? "?all=1" : ""}`);
export const manageEvent = (body: unknown) => hub<{ events: LibEvent[] }>("/events", { method: "POST", body: JSON.stringify(body) });

export const getMasters = () => hub<MastersData>("/masters");
export const manageMasters = (body: unknown) => hub<MastersData>("/masters", { method: "POST", body: JSON.stringify(body) });

export const searchAuthorities = (kind: string, q: string) =>
  hub<{ results: { id: string; name: string; type?: string }[] }>(
    `/authorities?kind=${encodeURIComponent(kind)}&q=${encodeURIComponent(q)}`,
  );

export const listItems = (biblioId: string) => hub<{ items: ItemRow[] }>(`/items?biblioId=${encodeURIComponent(biblioId)}`);
export const manageItem = (body: unknown) => hub<{ ok?: boolean; barcodes?: string[]; error?: string }>("/items", { method: "POST", body: JSON.stringify(body) });

// MARC: kirim byte mentah (bukan JSON). preview=1 → ringkasan tanpa tulis.
export async function importMarc(
  bytes: ArrayBuffer,
  opts: { preview?: boolean; copies?: number; collectionTypeId?: string; locationId?: string },
): Promise<{ count?: number; sample?: { title: string; authors: string; isbn: string | null; publisher: string | null; publishYear: number | null }[]; ok?: boolean; imported?: number; copiesMade?: number; failed?: number; errors?: string[]; error?: string }> {
  const qs = new URLSearchParams();
  if (opts.preview) qs.set("preview", "1");
  if (opts.copies) qs.set("copies", String(opts.copies));
  if (opts.collectionTypeId) qs.set("collectionTypeId", opts.collectionTypeId);
  if (opts.locationId) qs.set("locationId", opts.locationId);
  const res = await fetch(`${HUB}/api/lib/import/marc?${qs.toString()}`, {
    method: "POST",
    headers: { "x-library-key": KEY, "content-type": "application/octet-stream" },
    body: bytes,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Hub error ${res.status}`);
  return data;
}

// ---------- Anggota lokal ----------
export type Member = {
  id: string; memberCode: string; name: string; email: string | null; phone: string | null;
  memberType: string | null; memberTypeId: string | null; institution: string | null; gender: number | null;
  expireDate: string | null; isPending: boolean; expired: boolean; activeLoans: number;
};
export type MemberType = {
  id: string; name: string; isDefault: boolean; loanLimit: number; loanDays: number; memberDays: number;
  reserveEnabled: boolean; reserveLimit: number; reborrowLimit: number; finePerDay: number; graceDays: number;
};
export type MemberDetail = {
  id: string; memberCode: string; name: string; gender: number | null; birthDate: string | null;
  memberTypeId: string | null; address: string | null; email: string | null; phone: string | null;
  institution: string | null; notes: string | null; expireDate: string | null; registerDate: string | null; isPending: boolean;
  staffAlert: string | null; blockedUntil: string | null; blockReason: string | null; customData: Record<string, string> | null;
};
export const listMembers = (q?: string, take = 50, skip = 0) =>
  hub<{ total: number; members: Member[] }>(`/members?q=${encodeURIComponent(q ?? "")}&take=${take}&skip=${skip}`);
export const getMember = (id: string) =>
  hub<{ member: MemberDetail; fineBalance: number; fines: { date: string; debit: number; credit: number; description: string | null }[] }>(`/members?id=${encodeURIComponent(id)}`);
export const manageMember = (body: unknown) =>
  hub<{ ok?: boolean; id?: string; memberCode?: string; error?: string }>("/members", { method: "POST", body: JSON.stringify(body) });
export const listMemberTypes = () => hub<{ memberTypes: MemberType[] }>("/member-types");
export const manageMemberType = (body: unknown) => hub<{ memberTypes: MemberType[] }>("/member-types", { method: "POST", body: JSON.stringify(body) });

// ---------- Sirkulasi ----------
export type MemberSession = {
  member: { id: string; memberCode: string; name: string; memberTypeId: string | null; email: string | null; phone: string | null; expireDate: string | null; expired: boolean; isPending: boolean; staffAlert: string | null; blockedReason: string | null };
  loans: { loanId: string; barcode: string; title: string; loanedAt: string; dueDate: string; renewCount: number; overdue: boolean; lateDays: number; onsite?: boolean; recalled?: boolean }[];
  reserves: { reserveId: string; title: string; status: string; reservedAt: string; expiresAt: string | null }[];
  fineBalance: number;
  fines: { id: string; date: string; debit: number; credit: number; description: string | null; type: string; loanId: string | null }[];
};

export const kioskCall = (body: unknown) =>
  hub<Partial<MemberSession> & { ok?: boolean; error?: string; title?: string; dueDate?: string; alert?: string | null }>("/kiosk", { method: "POST", body: JSON.stringify(body) });

export type HoldRow = {
  id: string; biblioId: string; title: string; status: string; priority: number; position: number;
  reservedAt: string; readyAt: string | null; expiresAt: string | null;
  member: string; memberCode: string; phone: string | null; barcode: string | null; shelf: string | null;
};
export const getHolds = () => hub<{ expired: number; holds: HoldRow[] }>("/circulation?holds=1");

export type SruRecord = {
  title: string; sor: string | null; authors: string; isbn: string | null; edition: string | null; publisher: string | null;
  pubPlace: string | null; publishYear: number | null; collation: string | null; seriesTitle: string | null;
  classification: string | null; language: string | null; subjects: string | null; ddc: string | null;
};
export const sruLookup = (p: { server: string; url?: string; field: string; q: string }) =>
  hub<{ source: string; total: number | null; records: SruRecord[] }>(
    `/sru-lookup?server=${encodeURIComponent(p.server)}&url=${encodeURIComponent(p.url ?? "")}&field=${p.field}&q=${encodeURIComponent(p.q)}`,
  );

export type ReportGrid = { title: string; columns: string[]; rows: (string | number)[][] };
export const getReportGrid = (type: string, from?: string, to?: string) =>
  hub<ReportGrid>(`/reports/grid?type=${encodeURIComponent(type)}&from=${from ?? ""}&to=${to ?? ""}`);
export async function getReportGridCsv(type: string, from?: string, to?: string, format: "csv" | "xls" = "csv"): Promise<string> {
  const res = await fetch(`${HUB}/api/lib/reports/grid?type=${encodeURIComponent(type)}&from=${from ?? ""}&to=${to ?? ""}&format=${format}`, {
    headers: { "x-library-key": KEY }, cache: "no-store",
  });
  if (!res.ok) throw new Error(`Hub error ${res.status}`);
  return res.text();
}
export const searchMembers = (q: string) =>
  hub<{ members: { id: string; memberCode: string; name: string; memberType: string | null }[] }>(`/circulation?q=${encodeURIComponent(q)}`);
export const getMemberSession = (memberId: string) => hub<MemberSession>(`/circulation?memberId=${encodeURIComponent(memberId)}`);
export const circulate = (body: unknown) =>
  hub<{ ok?: boolean; error?: string; blocked?: boolean; title?: string; fine?: number; dueDate?: string; balance?: number; charged?: number; alert?: string | null; holdFor?: { member: string; phone: string | null; title: string; expiresAt: string } | null; expired?: number; refunded?: number; guest?: string; phone?: string | null; name?: string | null }>("/circulation", {
    method: "POST",
    body: JSON.stringify(body),
  });

// ---------- Aturan pinjam ----------
export type LoanRule = { id: string; membershipTypeId: string | null; collectionTypeId: string | null; maxLoans: number; loanDays: number; maxRenewals: number; finePerDay: number; graceDays: number };
export const getLoanRules = () =>
  hub<{ rules: LoanRule[]; memberTypes: { id: string; name: string }[]; collectionTypes: { id: string; name: string }[] }>("/loan-rules");
export const manageLoanRule = (body: unknown) =>
  hub<{ rules: LoanRule[]; memberTypes: { id: string; name: string }[]; collectionTypes: { id: string; name: string }[] }>("/loan-rules", { method: "POST", body: JSON.stringify(body) });

// ---------- Laporan ----------
export type ReportData = {
  summary: { titles: number; copies: number; available: number; borrowed: number; members: number; activeLoans: number; overdueCount: number; dueTodayCount: number; reservesReadyCount: number; pendingMembers: number; loansThisMonth: number; returnsThisMonth: number; totalFinesOutstanding: number; visitorsToday: number; visitorsTotal: number };
  byCollection: { name: string; count: number }[];
  byMemberType: { name: string; count: number }[];
  mostLoaned: { title: string; count: number }[];
  overdue: { member: string; memberCode: string; phone: string | null; title: string; barcode: string; dueDate: string; lateDays: number }[];
  dueToday: { member: string; memberCode: string; phone: string | null; title: string; barcode: string; dueDate: string }[];
  reservesReady: { member: string; memberCode: string; phone: string | null; title: string }[];
  outstandingFines: { name: string; memberCode: string; phone: string | null; balance: number }[];
};
export const getReports = () => hub<ReportData>("/reports");

// ---------- Permintaan buku / wishlist ----------
export type BookRequest = { id: string; title: string; author: string | null; isbn: string | null; note: string | null; status: string; createdAt: string; requester: string; memberCode: string | null; contact: string | null };
export const listRequests = (status?: string) =>
  hub<{ requests: BookRequest[]; counts: Record<string, number>; pending: number }>(`/requests?status=${encodeURIComponent(status ?? "")}`);
export const manageRequest = (body: unknown) => hub<{ ok?: boolean; error?: string }>("/requests", { method: "POST", body: JSON.stringify(body) });
export const createRequest = (body: { title: string; author?: string; isbn?: string; note?: string; memberId?: string; requesterName?: string; contact?: string }) =>
  hub<{ ok?: boolean; error?: string }>("/requests", { method: "POST", body: JSON.stringify({ op: "create", ...body }) });

// ---------- Buku tamu / kunjungan ----------
export const getVisits = () => hub<{ today: number; total: number }>("/visit");
export const checkinVisit = (body: { passportNumber?: string; memberCode?: string; name?: string; room?: string }) =>
  hub<{ ok?: boolean; name?: string; today?: number; total?: number; error?: string; passport?: { stamped: boolean; alreadyVisited: boolean; newBadges: string[] } | null }>(
    "/visit", { method: "POST", body: JSON.stringify(body) },
  );

// ---------- Serial / terbitan berkala ----------
export type Serial = {
  id: string; title: string; period: string | null; dateStart: string | null; dateEnd: string | null; notes: string | null;
  frequencyDays: number | null; graceDays: number; supplierId: string | null; lateCount: number;
  received: number; expected: number;
  kardex: { id: string; seqNumber: string | null; expectedDate: string | null; receivedDate: string | null; notes: string | null; claimedAt: string | null; claimCount: number; late: boolean }[];
};
export type LateIssue = { kardexId: string; serialId: string; title: string; seqNumber: string | null; expectedDate: string; lateDays: number; claimedAt: string | null; claimCount: number };
export const getLateIssues = () => hub<{ late: LateIssue[] }>("/serials?late=1");
export const getSerials = () => hub<{ serials: Serial[] }>("/serials");
export const manageSerial = (body: unknown) => hub<{ serials: Serial[] }>("/serials", { method: "POST", body: JSON.stringify(body) });

// ---------- Stock-take ----------
export type StockTakeData = {
  active: { id: string; name: string; startedAt: string; total: number; found: number; remaining: number; missing: { barcode: string; title: string }[] } | null;
  history: { id: string; name: string; startedAt: string; finishedAt: string | null }[];
};
export const getStocktake = () => hub<StockTakeData>("/stocktake");
export const manageStocktake = (body: unknown) => hub<StockTakeData>("/stocktake", { method: "POST", body: JSON.stringify(body) });

// ---------- Staf situs (peran berlapis) ----------
export type Staff = { id: string; name: string; role: string; perms: string[] | null; totpOn?: boolean };
export const getStaff = () => hub<{ staff: Staff[]; owner: { totpOn: boolean } }>("/staff");
export const manageStaff = (body: unknown) => hub<{ staff: Staff[] }>("/staff", { method: "POST", body: JSON.stringify(body) });
export const staffAuth = (pin: string, code?: string) => hub<{ ok?: boolean; name?: string; role?: string; perms?: string[] | null; error?: string }>("/staff", { method: "POST", body: JSON.stringify({ op: "auth", pin, code }) });
export const ownerCheck = (code?: string) => hub<{ ok?: boolean; required?: boolean }>("/staff", { method: "POST", body: JSON.stringify({ op: "ownerCheck", code }) });
export const totpCall = (body: unknown) => hub<{ ok?: boolean; secret?: string; uri?: string; recoveryCodes?: string[] }>("/staff", { method: "POST", body: JSON.stringify(body) });

// ---------- Hari libur ----------
export type Holiday = { id: string; date: string | null; weekday: number | null; description: string | null };
export const getHolidays = () => hub<{ holidays: Holiday[] }>("/holidays");
export const manageHoliday = (body: unknown) => hub<{ holidays: Holiday[] }>("/holidays", { method: "POST", body: JSON.stringify(body) });

// ---------- Area anggota (portal publik) ----------
export type MemberPortal = {
  member: { name: string; memberCode: string; email: string | null; phone: string | null; memberTypeId: string | null; expireDate: string | null; expired: boolean };
  activeLoans: { loanId: string; title: string; barcode: string; dueDate: string; renewCount: number; overdue: boolean; lateDays: number }[];
  history: { title: string; loanedAt: string; returnedAt: string | null; fine: number }[];
  reserves: { title: string; status: string; reservedAt: string }[];
  fineBalance: number;
};
export const memberLogin = (memberCode: string, pin: string) =>
  hub<{ ok?: boolean; memberId?: string; name?: string; error?: string }>("/member-portal", { method: "POST", body: JSON.stringify({ memberCode, pin }) });
export const getMemberPortal = (memberId: string) => hub<MemberPortal>(`/member-portal?memberId=${encodeURIComponent(memberId)}`);


// ---------- Akuisisi ----------
export type Fund = { id: string; name: string; fiscalYear: number; amount: number; committed: number; spent: number; remaining: number };
export type OrderRow = { id: string; number: string; status: string; orderedAt: string | null; createdAt: string; notes: string | null; supplier: string | null; lineCount: number; qty: number; received: number; total: number };
export type OrderLineT = { id: string; title: string; authors: string | null; isbn: string | null; publisher: string | null; quantity: number; unitPrice: number; receivedQty: number; status: string; fund: string | null; fundId: string | null; lineTotal: number };
export type InvoiceT = { id: string; orderId: string | null; number: string; invoiceDate: string | null; total: number; paidAt: string | null; notes: string | null };
export type OrderDetailT = { order: { id: string; number: string; status: string; notes: string | null; orderedAt: string | null; supplierId: string | null; supplier: string | null }; lines: OrderLineT[]; total: number; invoices: InvoiceT[] };
export const getFunds = () => hub<{ funds: Fund[] }>("/acquisitions?view=funds");
export const getOrders = (status?: string) => hub<{ orders: OrderRow[] }>(`/acquisitions?view=orders${status ? `&status=${status}` : ""}`);
export const getOrder = (id: string) => hub<OrderDetailT>(`/acquisitions?order=${encodeURIComponent(id)}`);
export const getInvoices = () => hub<{ invoices: InvoiceT[] }>("/acquisitions?view=invoices");
export const acquire = (body: unknown) => hub<{ ok?: boolean; id?: string; number?: string; barcodes?: string[]; error?: string; overBudget?: boolean }>("/acquisitions", { method: "POST", body: JSON.stringify(body) });

// ---------- Pinjam antar-perpustakaan (XB) ----------
export type InterloanRow = {
  id: string; role: "requester" | "owner"; status: string; biblioId: string; title: string; note: string | null; ownerNote: string | null;
  requesterName: string; ownerName: string; memberName: string | null; memberCode: string | null; memberPhone: string | null;
  barcode: string | null; callNumber: string | null; requestedAt: string; shippedAt: string | null; ownerDueAt: string | null;
  memberDueAt: string | null; overdue: boolean; memberOverdue: boolean; completedAt: string | null;
};
export type XbSearchHit = { id: string; title: string; authors: string; isbn: string | null; lenders: number; ownAvailable: number };
export type XbLender = { id: string; name: string; kecamatan: string | null; available: number; xbLoanDays: number };
export const getInterloans = (role?: string, status?: string) =>
  hub<{ interloans: InterloanRow[]; xb: { lend: boolean; loanDays: number } }>(`/interloan?${role ? `role=${role}&` : ""}${status ? `status=${status}` : ""}`);
export const searchInterloanTitles = (q: string) => hub<{ results: XbSearchHit[] }>(`/interloan?search=${encodeURIComponent(q)}`);
export const findLenders = (biblioId: string) => hub<{ libraries: XbLender[] }>(`/interloan?find=${encodeURIComponent(biblioId)}`);
export const interloanCall = (body: unknown) =>
  hub<{ ok?: boolean; id?: string; error?: string; barcode?: string; callNumber?: string; memberPhone?: string | null; memberName?: string | null; holdFor?: { member: string; phone: string | null; title: string } | null }>("/interloan", { method: "POST", body: JSON.stringify(body) });

// ---------- Rak kurasi ----------
export type ShelfRow = { id: string; title: string; description: string | null; isPublic: boolean; count: number };
export type ShelfDetail = { shelf: { id: string; title: string; description: string | null; isPublic: boolean }; items: { biblioId: string; note: string | null; title: string; authors: string }[] };
export const getShelves = () => hub<{ shelves: ShelfRow[] }>("/shelves");
export const getShelf = (id: string) => hub<ShelfDetail>(`/shelves?id=${encodeURIComponent(id)}`);
export const manageShelf = (body: unknown) => hub<{ ok?: boolean; id?: string; error?: string }>("/shelves", { method: "POST", body: JSON.stringify(body) });

// ---------- PDP ----------
export async function getMemberExport(id: string): Promise<string> {
  const res = await fetch(`${HUB}/api/lib/members?id=${encodeURIComponent(id)}&export=1`, { headers: { "x-library-key": KEY }, cache: "no-store" });
  if (!res.ok) throw new Error(`Hub error ${res.status}`);
  return res.text();
}

// ---------- Beranda publik ----------
export type HomeCard = { id: string; title: string; authors: string; publishYear: number | null; coverUrl: string | null; gmd: string; total: number; available: number };
export type HomeData = {
  stats: { titles: number; copies: number; members: number; activeLoans: number; loansYear: number; visitorsTotal: number; visitors30: number };
  newest: HomeCard[];
  popular: (HomeCard & { loans: number })[];
  ddc: number[];
  shelves: { id: string; title: string; description: string | null; count: number; covers: HomeCard[] }[];
  news: { id: string; title: string; slug: string; excerpt: string; isNews: boolean; at: string }[];
  features: { xbLend: boolean; kiosk: boolean };
};
export const getHome = (all = false) => hub<HomeData>(`/home${all ? "?all=1" : ""}`);
export const getPublicShelf = (id: string) =>
  hub<{ shelf: { id: string; title: string; description: string | null }; items: (HomeCard & { note: string | null })[] }>(`/home?shelf=${encodeURIComponent(id)}`);

export const getCards = (ids: string[]) => (ids.length ? hub<{ cards: HomeCard[] }>(`/home?cards=${encodeURIComponent(ids.join(","))}`).then((r) => r.cards) : Promise.resolve([] as HomeCard[]));

// ---------- Moderasi ulasan, log aktivitas, anggota massal ----------
export type ReviewRow = { id: string; biblioId: string; title: string; name: string; memberCode: string | null; rating: number | null; body: string; approved: boolean; createdAt: string };
export const listAllReviews = (take = 50, skip = 0) => hub<{ total: number; reviews: ReviewRow[] }>(`/reviews?all=1&take=${take}&skip=${skip}`);
export const moderateReview = (op: "hide" | "show" | "delete", id: string) => hub<{ ok?: boolean }>("/reviews", { method: "POST", body: JSON.stringify({ op, id }) });
export type AuditRow = { id: string; at: string; action: string; entity: string; entityId: string; detail: string | null };
export const getAudit = (take = 50, skip = 0, action = "") =>
  hub<{ total: number; actions: { action: string; count: number }[]; rows: AuditRow[] }>(`/audit?take=${take}&skip=${skip}&action=${encodeURIComponent(action)}`);
export const bulkMembers = (body: { op: "bulk-extend" | "bulk-clean"; months?: number; days?: number; memberTypeId?: string; dryRun?: boolean }) =>
  hub<{ ok?: boolean; count?: number; skipped?: number; error?: string }>("/members", { method: "POST", body: JSON.stringify(body) });
export type OrphanCounts = { authors: number; topics: number; publishers: number; places: number };
export const getOrphans = () => hub<OrphanCounts>("/authorities?orphans=1");
export const purgeOrphans = () => hub<{ ok?: boolean } & OrphanCounts>("/authorities", { method: "POST", body: JSON.stringify({ op: "purge-orphans" }) });

// ---------- Daftar bacaan pribadi anggota ----------
export type MyList = { id: string; title: string; count: number; has: boolean; items: { biblioId: string; title: string; authors: string }[] };
export const getMyLists = (memberId: string, biblioId = "") => hub<{ lists: MyList[] }>(`/my-lists?memberId=${encodeURIComponent(memberId)}&biblioId=${encodeURIComponent(biblioId)}`);
export const myListsCall = (body: unknown) => hub<{ ok?: boolean; id?: string; error?: string }>("/my-lists", { method: "POST", body: JSON.stringify(body) });
export const waTest = (phone: string) => hub<{ ok?: boolean; error?: string }>("/config", { method: "POST", body: JSON.stringify({ op: "wa-test", phone }) });
