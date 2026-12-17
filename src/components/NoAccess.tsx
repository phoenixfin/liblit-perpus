import { getT } from "@/lib/i18n";

export async function NoAccess({ module }: { module: string }) {
  const t = await getT();
  return (
    <div className="card text-center">
      <p className="font-semibold">{t("Akunmu tidak punya akses ke modul “{module}” 🔒", { module: t(module) })}</p>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Minta Admin perpus mengatur izin di menu Staf.")}</p>
    </div>
  );
}
