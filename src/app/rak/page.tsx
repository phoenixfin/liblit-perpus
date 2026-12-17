import Link from "next/link";
import { getHome } from "@/lib/hub";
import { getT } from "@/lib/i18n";
import { BookCover } from "@/components/BookCover";

export const dynamic = "force-dynamic";

export default async function RakPage() {
  const [home, t] = await Promise.all([getHome(true), getT()]);
  return (
    <div>
      <section className="hero">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <p className="eyebrow !text-white/70">{t("Pilihan pustakawan")}</p>
          <h1 className="display mt-1 text-4xl font-bold sm:text-5xl">{t("nav.shelves")}</h1>
          <p className="mt-3 max-w-xl text-lg text-white/80">{t("Daftar bacaan tematik yang disusun pustakawan — titik mulai yang baik saat kamu bingung mau baca apa.")}</p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-12">
        {home.shelves.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-dashed p-10 text-center" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
            <p className="display text-xl font-semibold" style={{ color: "var(--ink)" }}>{t("Belum ada rak pilihan")}</p>
            <p className="mt-1 text-sm">{t("Rak pilihan akan muncul di sini setelah pustakawan menyusunnya.")}</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {home.shelves.map((sh) => (
              <Link key={sh.id} href={`/rak/${sh.id}`} className="tile lift block !p-0 overflow-hidden">
                <div className="relative flex h-44 items-end justify-center gap-2 px-6 pt-6" style={{ background: "linear-gradient(180deg, color-mix(in srgb, var(--primary) 14%, var(--bg)), color-mix(in srgb, var(--primary) 4%, var(--bg)))" }}>
                  {sh.covers.slice(0, 3).map((c, i) => (
                    <span key={c.id} className="block w-[30%]" style={{ transform: `translateY(${i === 1 ? 0 : 10}px) rotate(${(i - 1) * 4}deg)` }}>
                      <BookCover title={c.title} authors={c.authors} coverUrl={c.coverUrl} size="fluid" />
                    </span>
                  ))}
                  <span className="absolute inset-x-0 bottom-0 h-2" style={{ background: "color-mix(in srgb, var(--primary) 30%, #5b4a36)" }} />
                </div>
                <div className="p-5">
                  <h2 className="display text-xl font-bold leading-snug">{sh.title}</h2>
                  <p className="mt-1 line-clamp-2 text-sm" style={{ color: "var(--muted)" }}>{sh.description || ""}</p>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--primary)" }}>{t("{n} judul", { n: sh.count })}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
