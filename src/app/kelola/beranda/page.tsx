import { getConfig, getCards } from "@/lib/hub";
import { isAdmin } from "@/lib/auth-site";
import { getT } from "@/lib/i18n";
import { cleanCarousel } from "@/lib/carousel";
import { CarouselEditor } from "@/components/CarouselEditor";
import { HomeEditor } from "@/components/HomeEditor";
import { cleanHome } from "@/lib/homeconfig";
import { asset } from "@/lib/asset";

export const dynamic = "force-dynamic";

export default async function BerandaPage() {
  const t = await getT();
  if (!(await isAdmin())) return <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Halaman ini khusus Admin.")}</p>;
  const cfg = await getConfig();
  const carousel = cleanCarousel(cfg.theme.carousel);
  const cards = await getCards([...new Set(carousel.slides.map((s) => s.bookId).filter((x): x is string => !!x))]);
  const picks = Object.fromEntries(cards.map((c) => [c.id, { id: c.id, title: c.title, authors: c.authors, coverUrl: asset(c.coverUrl) ?? null }]));
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Beranda 🖼️")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Atur tampilan beranda perpusmu: carousel sorotan, bagian mana yang tampil, teks, alamat dan jam buka.")}</p>
      </div>
      <h2 className="pt-2 text-lg font-bold">{t("Carousel sorotan")}</h2>
      <CarouselEditor initial={carousel} picks={picks} />
      <h2 className="border-t pt-6 text-lg font-bold" style={{ borderColor: "var(--line)" }}>{t("Susunan & isi beranda")}</h2>
      <HomeEditor initial={cleanHome(cfg.theme.home)} />
    </div>
  );
}
