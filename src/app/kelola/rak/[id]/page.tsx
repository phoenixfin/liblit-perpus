import Link from "next/link";
import { notFound } from "next/navigation";
import { getShelf, listCatalog } from "@/lib/hub";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { StateForm } from "@/components/StateForm";
import { saveShelfAction, addToShelfAction, removeFromShelfAction } from "../../actions";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function RakDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> }) {
  if (!(await can("rak"))) return <NoAccess module="rak" />;
  const { id } = await params;
  const t = await getT();
  const { q } = await searchParams;
  let d;
  try { d = await getShelf(id); } catch { notFound(); }
  const found = q?.trim() ? await listCatalog(q.trim(), 12, 0) : { total: 0, items: [] };
  const inShelf = new Set(d.items.map((i) => i.biblioId));
  // satu judul bisa punya beberapa eksemplar → tampilkan sekali
  const seen = new Set<string>();
  const results = found.items.filter((i) => (seen.has(i.biblio.id) ? false : (seen.add(i.biblio.id), true)));

  return (
    <div className="space-y-5">
      <div>
        <Link href="/kelola/rak" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Rak kurasi")}</Link>
        <h1 className="mt-1 text-xl font-bold">{d.shelf.title}</h1>
      </div>

      <div className="card">
        <StateForm action={saveShelfAction} submit={t("Simpan")}>
          <input type="hidden" name="id" value={d.shelf.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">{t("Judul rak")}</label><input name="title" defaultValue={d.shelf.title} required className="input" /></div>
            <div><label className="label">{t("Deskripsi")}</label><input name="description" defaultValue={d.shelf.description ?? ""} className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublic" defaultChecked={d.shelf.isPublic} /> {t("Publik")}</label>
          </div>
        </StateForm>
      </div>

      <section>
        <h2 className="mb-2 font-semibold">{t("Isi rak ({n})", { n: d.items.length })}</h2>
        <ul className="space-y-1">
          {d.items.map((i) => (
            <li key={i.biblioId} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
              <span><b>{i.title}</b> <span style={{ color: "var(--muted)" }}>— {i.authors}</span>{i.note && <span className="block text-xs" style={{ color: "var(--muted)" }}>💬 {i.note}</span>}</span>
              <form action={removeFromShelfAction}><input type="hidden" name="shelfId" value={d.shelf.id} /><input type="hidden" name="biblioId" value={i.biblioId} /><button className="text-xs text-red-600" type="submit">{t("Keluarkan")}</button></form>
            </li>
          ))}
          {d.items.length === 0 && <li className="text-sm" style={{ color: "var(--muted)" }}>{t("Rak masih kosong — cari buku di bawah.")}</li>}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">{t("Tambah buku")}</h2>
        <form className="mb-3 flex gap-2" method="get"><input name="q" defaultValue={q ?? ""} placeholder={t("Cari judul / pengarang / ISBN di koleksi…")} className="input" /><button className="btn-secondary shrink-0" type="submit">{t("Cari")}</button></form>
        <ul className="space-y-1">
          {results.map((r) => (
            <li key={r.biblio.id}>
              <form action={addToShelfAction} className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                <input type="hidden" name="shelfId" value={d.shelf.id} /><input type="hidden" name="biblioId" value={r.biblio.id} />
                <span className="min-w-48 flex-1"><b>{r.biblio.title}</b> <span style={{ color: "var(--muted)" }}>— {r.biblio.authors}</span></span>
                {inShelf.has(r.biblio.id) ? <span className="text-xs" style={{ color: "var(--success)" }}>{t("✓ sudah di rak")}</span> : (
                  <><input name="note" placeholder={t("Catatan kurator (opsional)")} className="input !w-56" /><button className="btn-secondary !px-2 !py-1 text-xs" type="submit">{t("+ Tambah")}</button></>
                )}
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
