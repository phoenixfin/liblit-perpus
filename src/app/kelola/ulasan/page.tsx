import Link from "next/link";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { listAllReviews } from "@/lib/hub";
import { moderateReviewAction } from "../actions";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";
const PER = 30;

export default async function UlasanPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const t = await getT();
  const page = Math.max(1, parseInt((await searchParams).page ?? "1", 10) || 1);
  const { total, reviews } = await listAllReviews(PER, (page - 1) * PER);
  const pages = Math.max(1, Math.ceil(total / PER));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">{t("Ulasan anggota 💬")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Sembunyikan ulasan yang tidak pantas (tidak tampil di situs publik) atau hapus permanen. {n} ulasan.", { n: total })}</p>
      </div>
      {reviews.length === 0 && <p className="card text-center text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada ulasan.")}</p>}
      <ul className="space-y-2.5">
        {reviews.map((r) => (
          <li key={r.id} className="card !p-4" style={r.approved ? undefined : { opacity: 0.65 }}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm"><Link href={`/buku/${r.biblioId}`} className="font-semibold underline" style={{ color: "var(--primary)" }}>{r.title || r.biblioId}</Link>
                  {r.rating != null && <span className="ml-2" aria-label={`${r.rating}/5`}>{"★".repeat(r.rating)}<span style={{ color: "var(--line)" }}>{"★".repeat(5 - r.rating)}</span></span>}</p>
                <p className="text-xs" style={{ color: "var(--muted)" }}>{r.name}{r.memberCode ? ` · ${r.memberCode}` : ""} · {new Date(r.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}{r.approved ? "" : ` · ${t("disembunyikan")}`}</p>
                {r.body && <p className="mt-1.5 whitespace-pre-line text-sm">{r.body}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                <form action={moderateReviewAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value={r.approved ? "hide" : "show"} /><button className="btn-secondary !px-3 !py-1.5 text-xs" type="submit">{r.approved ? t("Sembunyikan") : t("Tampilkan")}</button></form>
                <form action={moderateReviewAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="delete" /><button className="btn-danger !px-3 !py-1.5 text-xs" type="submit">{t("Hapus")}</button></form>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm">
          {page > 1 ? <Link href={`?page=${page - 1}`} className="btn-secondary">←</Link> : <span className="btn-secondary opacity-40">←</span>}
          <span style={{ color: "var(--muted)" }}>{t("Hal {p}/{n}", { p: page, n: pages })}</span>
          {page < pages ? <Link href={`?page=${page + 1}`} className="btn-secondary">→</Link> : <span className="btn-secondary opacity-40">→</span>}
        </nav>
      )}
    </div>
  );
}
