import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicShelf } from "@/lib/hub";
import { getT } from "@/lib/i18n";
import { BookCover } from "@/components/BookCover";

export const dynamic = "force-dynamic";

export default async function RakDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getT();
  let d;
  try { d = await getPublicShelf(id); } catch { notFound(); }
  return (
    <div>
      <section className="hero">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <Link href="/rak" className="text-sm text-white/70 hover:text-white">← {t("nav.shelves")}</Link>
          <h1 className="display mt-3 text-4xl font-bold sm:text-5xl">{d.shelf.title}</h1>
          {d.shelf.description && <p className="mt-3 max-w-2xl text-lg text-white/80">{d.shelf.description}</p>}
          <p className="mt-4 text-sm text-white/60">{t("{n} judul", { n: d.items.length })}</p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-12">
        <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {d.items.map((b) => (
            <li key={b.id}>
              <Link href={`/buku/${b.id}`} className="lift flex gap-5 rounded-2xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--line)" }}>
                <BookCover title={b.title} authors={b.authors} coverUrl={b.coverUrl} />
                <span className="min-w-0 flex-1 py-1">
                  <span className="display block text-lg font-bold leading-snug">{b.title}</span>
                  <span className="mt-0.5 block text-sm" style={{ color: "var(--muted)" }}>{b.authors || "—"}</span>
                  <span className="chip mt-2" style={b.available > 0 ? { background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" } : { background: "var(--line)", color: "var(--muted)" }}>
                    {b.available > 0 ? t("{a}/{b} tersedia", { a: b.available, b: b.total }) : t("home.allOut")}
                  </span>
                  {b.note && <span className="display mt-3 block border-l-2 pl-3 text-sm italic leading-relaxed" style={{ borderColor: "var(--accent)", color: "var(--ink)" }}>“{b.note}”</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {d.items.length === 0 && <p className="text-center" style={{ color: "var(--muted)" }}>{t("Rak ini masih kosong.")}</p>}
      </div>
    </div>
  );
}
