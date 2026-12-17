import Link from "next/link";
import { getReports, getConfig, listRequests } from "@/lib/hub";
import { getT } from "@/lib/i18n";
import { waLink, msgOverdue, msgDueToday, msgReady } from "@/lib/wa";

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");

function WA({ href }: { href: string | null }) {
  if (!href) return <span className="text-xs" style={{ color: "var(--muted)" }}>—</span>;
  return <a href={href} target="_blank" rel="noreferrer" className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-white" style={{ background: "#25D366" }}>WA</a>;
}

function StatCard({ href, label, value, tone }: { href: string; label: string; value: number | string; tone?: "danger" | "warn" | "ok" }) {
  const color = tone === "danger" ? "var(--danger)" : tone === "warn" ? "#b45309" : tone === "ok" ? "var(--success)" : "var(--ink)";
  return (
    <Link href={href} className="card !p-4 transition hover:shadow-md">
      <p className="text-xs" style={{ color: "var(--muted)" }}>{label}</p>
      <p className="mt-1 text-2xl font-bold" style={{ color }}>{value}</p>
    </Link>
  );
}

export default async function RingkasanPage() {
  const t = await getT();
  const [r, cfg, reqs] = await Promise.all([getReports(), getConfig(), listRequests("PENDING")]);
  const s = r.summary;
  const lib = cfg.theme.name || cfg.library.name;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t("Ringkasan 📋")}</h1>
        <div className="flex gap-2 text-sm">
          <Link href="/kelola/sirkulasi" className="btn-primary">{t("Sirkulasi")}</Link>
          <Link href="/kelola/tambah" className="btn-secondary">{t("+ Katalog")}</Link>
        </div>
      </div>

      {/* Kartu status yang bisa ditindak */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard href="/kelola/sirkulasi" label={t("Jatuh tempo hari ini")} value={s.dueTodayCount} tone={s.dueTodayCount ? "warn" : undefined} />
        <StatCard href="/kelola/laporan" label={t("Terlambat")} value={s.overdueCount} tone={s.overdueCount ? "danger" : undefined} />
        <StatCard href="/kelola/sirkulasi" label={t("Reservasi siap")} value={s.reservesReadyCount} tone={s.reservesReadyCount ? "ok" : undefined} />
        <StatCard href="/kelola/anggota" label={t("Anggota menunggu")} value={s.pendingMembers} tone={s.pendingMembers ? "warn" : undefined} />
        <StatCard href="/kelola/permintaan" label={t("Permintaan buku")} value={reqs.pending} tone={reqs.pending ? "warn" : undefined} />
        <StatCard href="/kelola/laporan" label={t("Denda tertunggak")} value={rupiah(s.totalFinesOutstanding)} tone={s.totalFinesOutstanding ? "danger" : undefined} />
      </div>

      {/* Reservasi siap diambil */}
      {r.reservesReady.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-semibold">{t("📗 Reservasi siap diambil ({n})", { n: r.reservesReady.length })}</h2>
          <ul className="divide-y" style={{ borderColor: "var(--line)" }}>
            {r.reservesReady.map((x, i) => (
              <li key={i} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span><b>{x.member}</b> · {x.title}</span>
                <WA href={waLink(x.phone, msgReady(lib, x.member, x.title, cfg.policy?.templates.ready))} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Jatuh tempo hari ini */}
      {r.dueToday.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-semibold">{t("⏳ Jatuh tempo hari ini ({n})", { n: r.dueToday.length })}</h2>
          <ul className="divide-y" style={{ borderColor: "var(--line)" }}>
            {r.dueToday.map((x, i) => (
              <li key={i} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span><b>{x.member}</b> · {x.title} <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>{x.barcode}</span></span>
                <WA href={waLink(x.phone, msgDueToday(lib, x.member, x.title, cfg.policy?.templates.dueToday))} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Terlambat */}
      {r.overdue.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-semibold" style={{ color: "var(--danger)" }}>{t("🚨 Terlambat ({n})", { n: r.overdue.length })}</h2>
          <ul className="divide-y" style={{ borderColor: "var(--line)" }}>
            {r.overdue.slice(0, 30).map((x, i) => (
              <li key={i} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span><b>{x.member}</b> · {x.title} <span style={{ color: "var(--danger)" }}>{t("· telat {n} hari", { n: x.lateDays })}</span></span>
                <WA href={waLink(x.phone, msgOverdue(lib, x.member, x.title, x.lateDays, cfg.policy?.templates.overdue))} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>{t("Nomor tanpa tombol WA = anggota belum punya nomor telepon.")} <Link href="/kelola/anggota" className="underline">{t("Lengkapi data anggota")}</Link>.</p>
        </section>
      )}

      {s.dueTodayCount === 0 && s.overdueCount === 0 && s.reservesReadyCount === 0 && (
        <p className="card text-center text-sm" style={{ color: "var(--muted)" }}>{t("Tidak ada yang perlu ditindak hari ini 🎉")}</p>
      )}
    </div>
  );
}
