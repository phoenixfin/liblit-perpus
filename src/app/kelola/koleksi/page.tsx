import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { listCatalog, getMasters } from "@/lib/hub";
import { getT } from "@/lib/i18n";
import { KoleksiTable } from "@/components/KoleksiTable";

export default async function KoleksiPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const sp = await searchParams;
  const t = await getT();
  const q = typeof sp.q === "string" ? sp.q : "";
  const perPage = 50;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const [{ total, items }, masters] = await Promise.all([listCatalog(q, perPage, (page - 1) * perPage), getMasters()]);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const qs = (p: number) => `?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) }).toString()}`;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t("Kelola koleksi 🗂️")}</h1>
        <span className="flex gap-2"><Link href="/kelola/sru" className="btn-secondary">{t("Salin katalog 🌐")}</Link><Link href="/kelola/label" className="btn-secondary">{t("Cetak label 🏷️")}</Link><Link href="/kelola/tambah" className="btn-primary">{t("+ Tambah katalog")}</Link></span>
      </div>
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder={t("Cari judul / pengarang / ISBN…")} className="input" />
        <button className="btn-secondary shrink-0" type="submit">{t("Cari")}</button>
      </form>
      <p className="mb-2 text-sm" style={{ color: "var(--muted)" }}>{t("{n} eksemplar · centang untuk edit massal", { n: total })}</p>

      {items.length === 0 ? (
        <p className="mt-6 text-center text-sm" style={{ color: "var(--muted)" }}>
          {t("Belum ada koleksi.")} <Link href="/kelola/tambah" className="underline">{t("Tambah")}</Link> {t("atau")} <Link href="/kelola/impor" className="underline">{t("impor")}</Link>.
        </p>
      ) : (
        <KoleksiTable items={items} masters={masters} />
      )}

      {totalPages > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-3 text-sm">
          {page > 1 ? <Link href={qs(page - 1)} className="btn-secondary">←</Link> : <span className="btn-secondary opacity-40">←</span>}
          <span style={{ color: "var(--muted)" }}>{t("Hal {p}/{n}", { p: page, n: totalPages })}</span>
          {page < totalPages ? <Link href={qs(page + 1)} className="btn-secondary">→</Link> : <span className="btn-secondary opacity-40">→</span>}
        </nav>
      )}
    </div>
  );
}
