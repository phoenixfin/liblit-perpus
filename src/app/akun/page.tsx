import Link from "next/link";
import { getMemberSession } from "@/lib/member-session";
import { getMemberPortal, getMyLists } from "@/lib/hub";
import { MyLists } from "@/components/MyLists";
import { StateForm } from "@/components/StateForm";
import { RenewButton } from "@/components/RenewButton";
import { loginAction, logoutAction } from "./actions";
import { PageHero } from "@/components/PageHero";
import { getT } from "@/lib/i18n";
import { Icon } from "@/components/Icon";

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function AkunPage() {
  const memberId = await getMemberSession();
  const t = await getT();

  if (!memberId) {
    return (
      <div>
        <PageHero eyebrow={t("nav.account")} title={t("Area anggota")} desc={t("Masuk untuk melihat pinjaman, riwayat, dan reservasimu.")} />
        <div className="relative z-10 mx-auto -mt-8 max-w-md px-4 pb-4">
        <div className="rounded-3xl border p-6 sm:p-8" style={{ background: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-md)" }}>
          <StateForm action={loginAction} submit="Masuk">
            <div><label className="label" htmlFor="memberCode">Nomor anggota</label><input id="memberCode" name="memberCode" required className="input font-mono" placeholder="mis. 20240001" /></div>
            <div><label className="label" htmlFor="pin">PIN</label><input id="pin" name="pin" type="password" required className="input" /></div>
          </StateForm>
          <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>Belum punya PIN? Minta pustakawan mengaturnya untukmu.</p>
        </div>
        <p className="mt-6 text-center text-sm"><Link href="/katalog" className="underline" style={{ color: "var(--accent)" }}>← {t("nav.catalog")}</Link></p>
        </div>
      </div>
    );
  }

  let portal;
  try { portal = await getMemberPortal(memberId); } catch {
    // sesi tak valid → paksa logout
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <p className="text-sm" style={{ color: "var(--muted)" }}>Sesi berakhir.</p>
        <form action={logoutAction}><button className="btn-primary mt-3" type="submit">Masuk lagi</button></form>
      </div>
    );
  }
  const m = portal.member;
  const myLists = (await getMyLists(memberId).catch(() => ({ lists: [] }))).lists;

  return (
    <div>
      <section className="hero">
        <div className="mx-auto flex max-w-3xl items-end justify-between gap-4 px-4 py-10 sm:py-12">
          <div>
            <p className="eyebrow !text-white/70">{t("nav.account")}</p>
            <h1 className="display mt-1 text-3xl font-bold sm:text-4xl">{t("Halo, {name}", { name: m.name })}</h1>
            <p className="mt-1 text-sm text-white/75">
              <span className="font-mono">{m.memberCode}</span>{m.expireDate ? " · " + t("berlaku s/d {date}", { date: tgl(m.expireDate) }) : ""}
              {m.expired && <span className="font-semibold text-red-200"> · {t("kedaluwarsa")}</span>}
            </p>
          </div>
          <form action={logoutAction}><button className="glass rounded-full px-4 py-2 text-sm font-semibold text-white" type="submit">{t("gate.exit")}</button></form>
        </div>
      </section>
      <div className="relative z-10 mx-auto -mt-6 max-w-3xl space-y-6 px-4 pb-6">
      <div className="grid grid-cols-3 gap-3">
        {[
          { v: portal.activeLoans.length, l: t("Dipinjam"), i: "book" as const },
          { v: portal.reserves.length, l: t("Reservasi"), i: "layers" as const },
          { v: rupiah(portal.fineBalance > 0 ? portal.fineBalance : 0), l: t("Denda"), i: "clock" as const },
        ].map((x) => (
          <div key={x.l} className="rounded-2xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-sm)" }}>
            <Icon name={x.i} size={18} className="opacity-50" />
            <p className="display mt-2 text-xl font-bold">{x.v}</p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{x.l}</p>
          </div>
        ))}
      </div>

      {portal.fineBalance > 0 && (
        <div className="rounded-xl px-4 py-3 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>
          Denda tertunggak: <b>{rupiah(portal.fineBalance)}</b>
        </div>
      )}

      <section>
        <h2 className="mb-2 font-semibold">Sedang dipinjam ({portal.activeLoans.length})</h2>
        {portal.activeLoans.length === 0 ? <p className="text-sm" style={{ color: "var(--muted)" }}>Tidak ada.</p> : (
          <ul className="space-y-1">
            {portal.activeLoans.map((l) => (
              <li key={l.loanId} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                <span className="min-w-0">
                  <span className="font-medium">{l.title}</span>
                  <span className="block text-xs" style={{ color: l.overdue ? "var(--danger)" : "var(--muted)" }}>
                    Jatuh tempo {tgl(l.dueDate)}{l.overdue ? ` · telat ${l.lateDays} hari` : ""}{l.renewCount ? ` · diperpanjang ${l.renewCount}×` : ""}
                  </span>
                </span>
                <RenewButton loanId={l.loanId} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {portal.reserves.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Reservasi</h2>
          <ul className="space-y-1">
            {portal.reserves.map((r, i) => (
              <li key={i} className="flex justify-between rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                <span>{r.title}</span><span className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>{r.status === "READY" ? "Siap diambil" : "Menunggu"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-semibold">Daftar bacaanku</h2>
        <MyLists lists={myLists} />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Riwayat peminjaman</h2>
        {portal.history.length === 0 ? <p className="text-sm" style={{ color: "var(--muted)" }}>Belum ada.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left" style={{ color: "var(--muted)" }}><th className="py-1">Judul</th><th className="py-1">Pinjam</th><th className="py-1">Kembali</th></tr></thead>
              <tbody>
                {portal.history.map((h, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: "var(--line)" }}>
                    <td className="py-1.5">{h.title}</td><td className="py-1.5 text-xs">{tgl(h.loanedAt)}</td><td className="py-1.5 text-xs">{tgl(h.returnedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
