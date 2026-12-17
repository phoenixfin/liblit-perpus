import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { Circulation } from "./Circulation";
import { getT } from "@/lib/i18n";

export default async function SirkulasiPage() {
  if (!(await can("sirkulasi"))) return <NoAccess module="sirkulasi" />;
  const t = await getT();
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">{t("Sirkulasi 🔄")}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t("Pinjam, kembali, perpanjang, reservasi & denda — untuk anggota perpusmu.")}
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          <Link href="/kelola/anggota" className="btn-secondary">{t("Anggota")}</Link>
          <Link href="/kelola/aturan" className="btn-secondary">{t("Aturan pinjam")}</Link>
        </div>
      </div>
      <Circulation />
    </div>
  );
}
