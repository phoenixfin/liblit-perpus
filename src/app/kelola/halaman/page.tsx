import { getConfig } from "@/lib/hub";
import { isAdmin } from "@/lib/auth-site";
import { getT } from "@/lib/i18n";
import { cleanPages } from "@/lib/blocks";
import { PagesEditor } from "@/components/PagesEditor";

export const dynamic = "force-dynamic";

export default async function HalamanPage() {
  const t = await getT();
  if (!(await isAdmin())) return <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Halaman ini khusus Admin.")}</p>;
  const cfg = await getConfig();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Halaman 📄")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Buat halaman sendiri — Tentang kami, aturan peminjaman, layanan anak, sejarah — dari blok teks, gambar, tautan, galeri, FAQ, dan video. Bisa ditampilkan di menu dan footer.")}</p>
      </div>
      <PagesEditor initial={cleanPages(cfg.theme.pages)} />
    </div>
  );
}
