import Link from "next/link";
import { getConfig, getVisits } from "@/lib/hub";
import { CheckinForm } from "@/components/CheckinForm";
import { PageHero } from "@/components/PageHero";
import { getT } from "@/lib/i18n";

export default async function KunjunganPage() {
  const [cfg, visits, t] = await Promise.all([getConfig(), getVisits(), getT()]);
  const name = cfg.theme.name || cfg.library.name;
  return (
    <div>
      <PageHero eyebrow={t("nav.guest")} title={t("Buku Tamu & Cap Paspor")} desc={t("Selamat datang di {name}. Tunjukkan Paspor Perpustakaan-mu untuk mendapat cap & badge aliansi.", { name })} />
      <div className="relative z-10 mx-auto -mt-8 max-w-md px-4 pb-4">
        <div className="rounded-3xl border p-6 sm:p-8" style={{ background: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-md)" }}>
          <CheckinForm initialToday={visits.today} />
        </div>
        <p className="mt-6 text-center text-sm"><Link href="/katalog" className="underline" style={{ color: "var(--accent)" }}>← {t("nav.catalog")}</Link></p>
      </div>
    </div>
  );
}
