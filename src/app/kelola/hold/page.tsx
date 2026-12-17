import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { getHolds } from "@/lib/hub";
import { HoldBoard } from "@/components/HoldBoard";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function HoldPage() {
  if (!(await can("sirkulasi"))) return <NoAccess module="sirkulasi" />;
  const { holds, expired } = await getHolds();
  const t = await getT();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">{t("Papan Hold & Reservasi 📌")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          <span dangerouslySetInnerHTML={{ __html: t("Buku <b>siap diambil</b> disimpan di rak hold sampai batas ambil; lewat batas, otomatis jatuh ke antrean berikutnya.") }} />
          {expired > 0 && <> · {t("{n} hold baru saja kedaluwarsa.", { n: expired })}</>}
        </p>
      </div>
      <HoldBoard holds={holds} />
    </div>
  );
}
