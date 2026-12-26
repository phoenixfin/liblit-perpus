import Link from "next/link";
import { opacSearch, getMasters, getLocalClasses, type OpacTitle } from "@/lib/hub";
import { getT } from "@/lib/i18n";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

const DDC: [string, string][] = [["0", "Karya umum"], ["1", "Filsafat & psikologi"], ["2", "Agama"], ["3", "Ilmu sosial"], ["4", "Bahasa"], ["5", "Sains"], ["6", "Teknologi"], ["7", "Seni & olahraga"], ["8", "Sastra"], ["9", "Sejarah & geografi"]];
const SORTS: [string, string][] = [["newest", "Terbaru"], ["popular", "Terpopuler"], ["title", "A–Z"], ["year", "Tahun terbit"]];

export default async function KatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const t = await getT();
  const q = sp.q ?? "";
  const adv = { title: sp.title, author: sp.author, subject: sp.subject, isbn: sp.isbn, year: sp.year, gmd: sp.gmd, tag: sp.tag };
  const hasAdv = Object.values(adv).some((v) => v && v.trim());
  const sort = SORTS.some(([k]) => k === sp.sort) ? sp.sort! : "newest";
  const ddc = /^\d$/.test(sp.ddc ?? "") ? sp.ddc! : "";
  const onlyAvail = sp.available === "1";
  const lclass = sp.lclass ?? "";
  const params = { q, ...adv, sort, ddc, lclass, available: onlyAvail ? "1" : "" };
  const perPage = 24;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const [result, masters, classes] = await Promise.all([opacSearch(params, perPage, (page - 1) * perPage), getMasters(), getLocalClasses().then((r) => r.classes.filter((c) => c.count > 0)).catch(() => [])]);
  const totalPages = Math.max(1, Math.ceil(result.total / perPage));
  const href = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...over })) if (v && String(v).trim() && !(k === "sort" && v === "newest") && !(k === "page" && v === "1")) u.set(k, String(v));
    const qs = u.toString();
    return "/katalog" + (qs ? "?" + qs : "");
  };
  const pill = (on: boolean) => on
    ? { background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" }
    : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--line)" };

  return (
    <div>
      <section className="hero">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <p className="eyebrow !text-white/70">{t("Katalog")}</p>
          <h1 className="display mt-1 text-3xl font-bold sm:text-4xl">{t("Jelajahi koleksi")}</h1>
          <form action="/katalog" className="mt-6 max-w-2xl">
            <div className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-lg" style={{ color: "var(--ink)" }}>
              <Icon name="search" className="shrink-0 opacity-50" />
              <input type="search" name="q" defaultValue={q} placeholder={t("home.placeholder")} className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] outline-none" aria-label={t("home.search")} />
              <button className="rounded-full px-6 py-2.5 text-sm font-semibold text-white" style={{ background: "var(--accent)" }} type="submit">{t("home.search")}</button>
            </div>
            <details className="mt-4 text-sm text-white/90" open={hasAdv}>
              <summary className="cursor-pointer select-none font-medium">{t("home.adv")}</summary>
              <div className="mt-3 grid gap-2 rounded-2xl p-3 sm:grid-cols-2 glass">
                <input name="title" defaultValue={adv.title} placeholder={t("home.f.title")} className="input text-ink" />
                <input name="author" defaultValue={adv.author} placeholder={t("home.f.author")} className="input text-ink" />
                <input name="subject" defaultValue={adv.subject} placeholder={t("home.f.subject")} className="input text-ink" />
                <input name="isbn" defaultValue={adv.isbn} placeholder={t("home.f.isbn")} className="input text-ink" />
                <input name="year" defaultValue={adv.year} placeholder={t("home.f.year")} className="input text-ink" />
                <select name="gmd" defaultValue={adv.gmd ?? ""} className="input text-ink">
                  <option value="">{t("home.f.allMedia")}</option>
                  {masters.gmds.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <div className="sm:col-span-2"><button className="rounded-full px-5 py-2 text-sm font-semibold text-white" style={{ background: "var(--accent)" }} type="submit">{t("home.apply")}</button></div>
              </div>
            </details>
          </form>
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-6xl px-4">
        {/* filter cepat */}
        <div className="-mt-5 rounded-2xl border p-3 sm:p-4" style={{ background: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-md)" }}>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{t("Urutkan")}</span>
            {SORTS.map(([k, l]) => <Link key={k} href={href({ sort: k, page: "1" })} className="rounded-full border px-3.5 py-1.5 font-medium" style={pill(sort === k)}>{t(l)}</Link>)}
            <span className="mx-1 hidden h-5 w-px sm:block" style={{ background: "var(--line)" }} />
            <Link href={href({ available: onlyAvail ? "" : "1", page: "1" })} className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-medium" style={pill(onlyAvail)}>
              {onlyAvail && <Icon name="check" size={14} />}{t("Hanya yang tersedia")}
            </Link>
          </div>
          {classes.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3 text-[13px]" style={{ borderColor: "var(--line)" }}>
              <span className="mr-1 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{t("Kelas perpustakaan")}</span>
              <Link href={href({ lclass: "", page: "1" })} className="rounded-full border px-3 py-1" style={pill(!lclass)}>{t("Semua")}</Link>
              {classes.map((c) => <Link key={c.id} href={href({ lclass: c.id, page: "1" })} className="rounded-full border px-3 py-1" style={pill(lclass === c.id)}>{c.name}</Link>)}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3 text-[13px]" style={{ borderColor: "var(--line)" }}>
            <Link href={href({ ddc: "", page: "1" })} className="rounded-full border px-3 py-1" style={pill(!ddc)}>{t("Semua subjek")}</Link>
            {DDC.map(([d, n]) => <Link key={d} href={href({ ddc: d, page: "1" })} className="rounded-full border px-3 py-1" style={pill(ddc === d)}>{t(n)}</Link>)}
          </div>
        </div>

        <p className="mt-6 text-sm" style={{ color: "var(--muted)" }}>
          {t("home.count", { n: result.total.toLocaleString("id-ID") })}{q ? <> {t("home.forQ")} “<b style={{ color: "var(--ink)" }}>{q}</b>”</> : null}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {result.titles.map((b: OpacTitle) => {
            const ok = b.availableCopies > 0;
            return (
              <Link key={b.id} href={`/buku/${b.id}`} className="group block">
                <div className="lift relative rounded-md">
                  <BookCover title={b.title} authors={b.authors} coverUrl={b.coverUrl} size="fluid" />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow"
                    style={ok ? { background: "#fff", color: "var(--success)" } : { background: "rgba(0,0,0,.65)", color: "#fff" }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: ok ? "var(--success)" : "#bbb" }} />
                    {ok ? `${b.availableCopies}/${b.totalCopies}` : t("home.allOut")}
                  </span>
                </div>
                <p className="display mt-3 line-clamp-2 text-[15px] font-semibold leading-snug group-hover:underline">{b.title}</p>
                <p className="mt-0.5 line-clamp-1 text-xs" style={{ color: "var(--muted)" }}>{b.authors || "—"}</p>
                <p className="text-[11px]" style={{ color: "var(--muted)" }}>{[b.publishYear, b.gmd !== "Buku" ? b.gmd : null].filter(Boolean).join(" · ")}</p>
              </Link>
            );
          })}
        </div>

        {result.titles.length === 0 && (
          <div className="mx-auto mt-6 max-w-md rounded-2xl border p-8 text-center" style={{ background: "var(--surface)", borderColor: "var(--line)" }}>
            <p className="display text-xl font-semibold">{t("home.none")}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{q || hasAdv || ddc ? t("home.tryOther") : t("home.cataloging")}</p>
            {(q || hasAdv) && <Link href={`/usulkan${q ? `?title=${encodeURIComponent(q)}` : ""}`} className="btn-secondary mt-4 inline-flex">{t("home.suggestThis")}</Link>}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-12 flex items-center justify-center gap-3 text-sm" aria-label="Halaman">
            {page > 1 ? <Link href={href({ page: String(page - 1) })} className="btn-secondary">{t("home.prev")}</Link> : <span className="btn-secondary opacity-40">{t("home.prev")}</span>}
            <span style={{ color: "var(--muted)" }}>{t("home.page", { p: page, n: totalPages })}</span>
            {page < totalPages ? <Link href={href({ page: String(page + 1) })} className="btn-secondary">{t("home.next")}</Link> : <span className="btn-secondary opacity-40">{t("home.next")}</span>}
          </nav>
        )}
      </div>
    </div>
  );
}
