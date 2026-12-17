import { getConfig } from "@/lib/hub";
import { isAdmin } from "@/lib/auth-site";
import { getT } from "@/lib/i18n";
import { ThemeEditor } from "@/components/ThemeEditor";

export const dynamic = "force-dynamic";

export default async function TemaPage() {
  const t = await getT();
  if (!(await isAdmin())) return <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Halaman ini khusus Admin.")}</p>;
  const cfg = await getConfig();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Tampilan situs 🎨")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {t("Sesuaikan warna, huruf, dan bentuk agar sesuai karakter perpusmu. Tata letak dan sistemnya tetap sama untuk semua perpustakaan.")}
        </p>
      </div>
      <ThemeEditor initial={cfg.theme} siteUrl={cfg.library.siteUrl ?? ""} slug={cfg.library.slug} />
    </div>
  );
}
