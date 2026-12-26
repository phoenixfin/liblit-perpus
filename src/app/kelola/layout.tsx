import Link from "next/link";
import { getRole, allowedPerms } from "@/lib/auth-site";
import { unlockAction, lockAction } from "./actions";
import { StateForm } from "@/components/StateForm";
import { KelolaNav } from "@/components/KelolaNav";
import { getT, type Key } from "@/lib/i18n";

// [href, label, adminOnly?, modul] — dikelompokkan agar menu tidak menumpuk
type Tab = [string, Key, boolean | undefined, string | undefined];
const GROUPS: { title: Key | ""; tabs: Tab[] }[] = [
  { title: "", tabs: [["/kelola", "tab.summary", undefined, undefined]] },
  { title: "grp.catalog", tabs: [
    ["/kelola/koleksi", "tab.collection", undefined, "koleksi"],
    ["/kelola/tambah", "tab.add", undefined, "koleksi"],
    ["/kelola/impor", "tab.io", undefined, "koleksi"],
    ["/kelola/sru", "tab.sru", undefined, "koleksi"],
    ["/kelola/otoritas", "tab.authority", undefined, "koleksi"],
    ["/kelola/klasifikasi", "tab.class", undefined, "koleksi"],
    ["/kelola/katalogisasi", "tab.cataloging", true, undefined],
  ] },
  { title: "grp.inventory", tabs: [
    ["/kelola/stocktake", "tab.stocktake", undefined, "koleksi"],
    ["/kelola/label", "tab.labels", undefined, "koleksi"],
    ["/kelola/serial", "tab.serials", undefined, "koleksi"],
    ["/kelola/akuisisi", "tab.acq", undefined, "akuisisi"],
    ["/kelola/permintaan", "tab.requests", undefined, "koleksi"],
  ] },
  { title: "grp.circ", tabs: [
    ["/kelola/sirkulasi", "tab.circ", undefined, "sirkulasi"],
    ["/kelola/hold", "tab.holds", undefined, "sirkulasi"],
    ["/kelola/antarperpus", "tab.xb", undefined, "sirkulasi"],
    ["/kelola/aturan", "tab.rules", undefined, "sirkulasi"],
  ] },
  { title: "grp.people", tabs: [["/kelola/anggota", "tab.members", undefined, "anggota"]] },
  { title: "grp.readers", tabs: [
    ["/kelola/rak", "tab.shelves", undefined, "rak"],
    ["/kelola/ulasan", "tab.reviews", undefined, "koleksi"],
  ] },
  { title: "grp.reports", tabs: [["/kelola/laporan", "tab.reports", undefined, "laporan"]] },
  { title: "grp.site", tabs: [
    ["/kelola/beranda", "tab.home", true, undefined],
    ["/kelola/halaman", "tab.pages", true, undefined],
    ["/kelola/agenda", "tab.events", true, undefined],
    ["/kelola/tema", "tab.theme", true, undefined],
  ] },
  { title: "grp.admin", tabs: [["/kelola/staf", "tab.staff", true, undefined], ["/kelola/log", "tab.log", true, undefined]] },
];

export default async function KelolaLayout({ children }: { children: React.ReactNode }) {
  const role = await getRole();
  const t = await getT();
  if (!role) {
    return (
      <div className="mx-auto max-w-sm px-4 py-20">
        <h1 className="text-xl font-bold">{t("gate.title")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {t("gate.sub")}
        </p>
        <div className="card mt-5">
          <StateForm action={unlockAction} submit={t("gate.enter")}>
            <div>
              <label className="label" htmlFor="pin">{t("gate.pin")}</label>
              <input id="pin" name="pin" type="password" className="input" required autoFocus />
            </div>
            <div>
              <label className="label" htmlFor="code">{t("gate.code")}</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" className="input font-mono" maxLength={12} />
            </div>
          </StateForm>
        </div>
      </div>
    );
  }

  const perms = await allowedPerms();
  const groups = GROUPS.map((g) => ({
    title: g.title ? t(g.title) : "",
    items: g.tabs.filter(([, , adminOnly, mod]) => (role === "ADMIN" || !adminOnly) && (!mod || perms === "*" || perms.includes(mod))).map(([href, label]) => ({ href, label: t(label) })),
  })).filter((g) => g.items.length > 0);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--accent)" }}>
          {t("panel")} · {role === "ADMIN" ? t("role.admin") : t("role.librarian")}
        </p>
        <form action={lockAction}>
          <button className="text-xs" style={{ color: "var(--muted)" }} type="submit">{t("gate.exit")}</button>
        </form>
      </div>
      <div className="mt-3 gap-8 lg:flex">
        <KelolaNav groups={groups} />
        <div className="min-w-0 flex-1 py-6 lg:pt-1">{children}</div>
      </div>
    </div>
  );
}
