import Link from "next/link";
import { sruLookup } from "@/lib/hub";
import { addFromSruAction } from "../actions";
import { StateForm } from "@/components/StateForm";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function SruPage({ searchParams }: { searchParams: Promise<{ field?: string; q?: string; server?: string; url?: string }> }) {
  const sp = await searchParams;
  const t = await getT();
  const field = sp.field === "title" || sp.field === "author" ? sp.field : "isbn";
  const server = sp.server === "custom" ? "custom" : "loc";
  let result: Awaited<ReturnType<typeof sruLookup>> | null = null;
  let error = "";
  if (sp.q?.trim()) {
    try { result = await sruLookup({ server, url: sp.url, field, q: sp.q.trim() }); } catch (e) { error = (e as Error).message; }
  }

  return (
    <div className="space-y-4">
      <div>
        <Link href="/kelola/koleksi" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Koleksi")}</Link>
        <h1 className="mt-1 text-xl font-bold">{t("Salin katalog dari perpustakaan lain 🌐")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {t("Copy cataloging via SRU (padanan Z39.50): cari di katalog eksternal, lalu tambahkan record-nya — tanpa mengetik ulang. Server yang hanya mendukung Z39.50 murni tidak terjangkau.")}
        </p>
      </div>

      <form className="card flex flex-wrap items-end gap-3" method="get">
        <div><label className="label">{t("Server")}</label>
          <select name="server" defaultValue={server} className="input"><option value="loc">Library of Congress</option><option value="custom">{t("SRU lain (URL)…")}</option></select></div>
        <div className="min-w-48"><label className="label">{t("URL SRU (bila “SRU lain”)")}</label><input name="url" defaultValue={sp.url ?? ""} className="input" placeholder="https://…/sru" /></div>
        <div><label className="label">{t("Cari berdasarkan")}</label>
          <select name="field" defaultValue={field} className="input"><option value="isbn">ISBN</option><option value="title">{t("Judul")}</option><option value="author">{t("Pengarang")}</option></select></div>
        <div className="min-w-48 flex-1"><label className="label">{t("Kata kunci")}</label><input name="q" defaultValue={sp.q ?? ""} className="input" required /></div>
        <button className="btn-primary" type="submit">{t("Cari")}</button>
      </form>

      {error && <p className="rounded-xl px-4 py-3 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{error}</p>}
      {result && (
        <>
          <p className="text-sm" style={{ color: "var(--muted)" }}>{t("{source} · {n} record ditampilkan{of}", { source: result.source, n: result.records.length, of: result.total != null ? t(" dari {total}", { total: result.total }) : "" })}</p>
          {result.records.length === 0 && <p className="text-sm">{t("Tidak ada hasil.")}</p>}
          <ul className="space-y-2">
            {result.records.map((r, i) => (
              <li key={i} className="card !p-4">
                <p className="font-semibold">{r.title}</p>
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  {[r.authors, r.publisher, r.publishYear, r.isbn && `ISBN ${r.isbn}`, r.ddc && `DDC ${r.ddc}`].filter(Boolean).join(" · ")}
                </p>
                <div className="mt-2">
                  <StateForm action={addFromSruAction} submit={t("Tambah ke katalog (1 eksemplar)")}>
                    <input type="hidden" name="record" value={JSON.stringify(r)} />
                  </StateForm>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
