import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { listRequests } from "@/lib/hub";
import { setRequestStatusAction, deleteRequestAction } from "../actions";
import { getT } from "@/lib/i18n";

const tgl = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const LABEL: Record<string, string> = { PENDING: "Menunggu", APPROVED: "Disetujui", FULFILLED: "Terpenuhi", REJECTED: "Ditolak" };
const TABS = ["", "PENDING", "APPROVED", "FULFILLED", "REJECTED"];

function StatusBtn({ id, status, label }: { id: string; status: string; label: string }) {
  return (
    <form action={setRequestStatusAction} className="inline">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={status} />
      <button className="btn-secondary !px-2 !py-0.5 text-xs" type="submit">{label}</button>
    </form>
  );
}

export default async function PermintaanPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!(await can("koleksi"))) return <NoAccess module="koleksi" />;
  const sp = await searchParams;
  const t = await getT();
  const status = typeof sp.status === "string" ? sp.status : "";
  const { requests, counts, pending } = await listRequests(status);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Permintaan buku 💡")} {pending > 0 && <span className="chip" style={{ background: "color-mix(in srgb, var(--accent) 15%, transparent)", color: "var(--accent)" }}>{t("{n} baru", { n: pending })}</span>}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Usulan pengunjung agar perpus mengadakan judul tertentu.")}</p>
      </div>

      <nav className="flex flex-wrap gap-1 text-sm">
        {TABS.map((s) => (
          <Link key={s || "all"} href={s ? `?status=${s}` : "?"} className="rounded-full px-3 py-1"
            style={status === s ? { background: "var(--primary)", color: "#fff" } : { background: "var(--line)", color: "var(--muted)" }}>
            {s ? t(LABEL[s]) : t("Semua")}{s && counts[s] ? ` (${counts[s]})` : ""}
          </Link>
        ))}
      </nav>

      <div className="space-y-2">
        {requests.map((r) => (
          <div key={r.id} className="card !p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold">{r.title}{r.author ? <span className="font-normal" style={{ color: "var(--muted)" }}> — {r.author}</span> : null}</p>
                {r.isbn && <p className="font-mono text-xs" style={{ color: "var(--muted)" }}>ISBN {r.isbn}</p>}
                {r.note && <p className="mt-1 text-sm">“{r.note}”</p>}
                <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                  {t("oleh")} <b>{r.requester}</b>{r.memberCode ? ` (${r.memberCode})` : ""}{r.contact ? ` · ${r.contact}` : ""} · {tgl(r.createdAt)}
                </p>
              </div>
              <span className="chip shrink-0" style={{ background: "var(--line)", color: "var(--muted)" }}>{t(LABEL[r.status] ?? r.status)}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {r.status !== "APPROVED" && <StatusBtn id={r.id} status="APPROVED" label={t("Setujui")} />}
              {r.status !== "FULFILLED" && <StatusBtn id={r.id} status="FULFILLED" label={t("Sudah diadakan")} />}
              {r.status !== "REJECTED" && <StatusBtn id={r.id} status="REJECTED" label={t("Tolak")} />}
              <Link href="/kelola/tambah" className="btn-secondary !px-2 !py-0.5 text-xs">{t("+ Katalogkan")}</Link>
              <form action={deleteRequestAction} className="inline"><input type="hidden" name="id" value={r.id} /><button className="ml-1 text-xs text-red-600" type="submit">{t("Hapus")}</button></form>
            </div>
          </div>
        ))}
        {requests.length === 0 && <p className="card text-center text-sm" style={{ color: "var(--muted)" }}>{t("Belum ada permintaan.")}</p>}
      </div>
    </div>
  );
}
