import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { getConfig, getMasters } from "@/lib/hub";
import { addBookAction, searchAuthoritiesAction, isbnLookupAction } from "../actions";
import { BiblioForm } from "@/components/BiblioForm";
import { getT } from "@/lib/i18n";

export default async function TambahPage() {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const t = await getT();
  const [cfg, masters] = await Promise.all([getConfig(), getMasters()]);
  return (
    <div>
      <div className="mb-4">
        <h1 className="text-xl font-bold">{t("Tambah katalog 📚")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {t("Katalogisasi lengkap: pengarang & subjek berdasar autoritas bersama, plus eksemplar. Judul yang sama otomatis digabung ke pool aliansi.")}
        </p>
      </div>
      <BiblioForm
        action={addBookAction}
        masters={masters}
        config={cfg.catalogConfig}
        search={searchAuthoritiesAction}
        lookup={isbnLookupAction}
        mode="add"
      />
    </div>
  );
}
