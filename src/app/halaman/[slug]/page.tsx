import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/hub";
import { cleanPages } from "@/lib/blocks";
import { PageHero } from "@/components/PageHero";
import { BlockView } from "@/components/Blocks";

export const dynamic = "force-dynamic";

async function find(slug: string) {
  const cfg = await getConfig();
  return { cfg, page: cleanPages(cfg.theme.pages).find((p) => p.slug === slug) };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { page } = await find(slug).catch(() => ({ page: undefined }));
  return page ? { title: page.title, description: page.desc } : {};
}

// Halaman buatan perpus (Tentang, Aturan peminjaman, Layanan, …) — disusun dari blok konten di Kelola → Halaman.
export default async function CustomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { cfg, page } = await find(slug);
  if (!page) notFound();
  return (
    <div>
      <PageHero eyebrow={cfg.theme.name || cfg.library.name} title={page.title} desc={page.desc} />
      <div className="pb-4">
        {page.blocks.filter((b) => b.show).map((b) => <BlockView key={b.id} b={b} wrap="max-w-4xl" />)}
        {page.blocks.filter((b) => b.show).length === 0 && <p className="sec mx-auto max-w-3xl px-4 text-center text-sm" style={{ color: "var(--muted)" }}>Halaman ini belum berisi konten.</p>}
      </div>
    </div>
  );
}
