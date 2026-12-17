import Link from "next/link";
import { getInterloans, searchInterloanTitles, findLenders, type InterloanRow } from "@/lib/hub";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { StateForm } from "@/components/StateForm";
import { getT, type TFn, type Key } from "@/lib/i18n";
import { xbRequestAction, xbStepAction } from "../actions";

export const dynamic = "force-dynamic";

const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—");
const st = (t: TFn, k: string) => t(`xb.st.${k}` as Key);

// Aksi berikutnya: [action, label, perluHari?, perluCatatan?]
function steps(r: InterloanRow, t: TFn): [string, string, boolean?, boolean?][] {
  if (r.role === "requester") {
    if (r.status === "REQUESTED" || r.status === "APPROVED") return [["cancel", t("xb.a.cancel")]];
    if (r.status === "SHIPPED") return [["receive", t("xb.a.receive")]];
    if (r.status === "RECEIVED") return [["handover", t("xb.a.handover"), true], ["shipBack", t("xb.a.shipBackCancel")]];
    if (r.status === "ON_LOAN") return [["memberReturn", t("xb.a.memberReturn")]];
    if (r.status === "RETURNED") return [["shipBack", t("xb.a.shipBack")]];
  } else {
    if (r.status === "REQUESTED") return [["approve", t("xb.a.approve")], ["reject", t("xb.a.reject"), false, true]];
    if (r.status === "APPROVED") return [["ship", t("xb.a.ship")], ["reject", t("xb.a.cancel"), false, true]];
    if (r.status === "SHIPPED_BACK") return [["receiveBack", t("xb.a.receiveBack")]];
  }
  return [];
}

function Card({ r, t }: { r: InterloanRow; t: TFn }) {
  const out = r.role === "requester";
  return (
    <div className="card !p-4 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold">{r.title}</p>
        <span className="chip">{st(t, r.status)}</span>
      </div>
      <p className="text-xs" style={{ color: "var(--muted)" }}>
        {out ? <>{t("dari {owner} untuk {member} ({code})", { owner: r.ownerName, member: r.memberName ?? "", code: r.memberCode ?? "" })}</> : <>{t("diminta {name}", { name: r.requesterName })}</>}{t(" · diminta {date}", { date: tgl(r.requestedAt) })}
        {r.barcode && <>{t(" · eksemplar ")}<span className="font-mono">{r.barcode}</span>{r.callNumber ? ` (${r.callNumber})` : ""}</>}
      </p>
      {(r.ownerDueAt || r.memberDueAt) && (
        <p className="text-xs">
          {r.ownerDueAt && <span style={r.overdue ? { color: "var(--danger)" } : undefined}>{t("Jatuh tempo ke pemilik: ")}<b>{tgl(r.ownerDueAt)}</b>{r.overdue ? t(" (lewat)") : ""}</span>}
          {out && r.memberDueAt && <span style={r.memberOverdue ? { color: "var(--danger)" } : undefined}>{t(" · jatuh tempo anggota: ")}<b>{tgl(r.memberDueAt)}</b>{r.memberOverdue ? t(" (lewat)") : ""}</span>}
        </p>
      )}
      {r.note && <p className="text-xs">Catatan: {r.note}</p>}
      {r.ownerNote && <p className="text-xs">Catatan pemilik: {r.ownerNote}</p>}
      <div className="flex flex-wrap gap-3">
        {steps(r, t).map(([action, label, days, note]) => (
          <div key={action} className="min-w-40">
            <StateForm action={xbStepAction} submit={label}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="action" value={action} />
              {days && <div><label className="label">{t("Lama pinjam anggota (hari)")}</label><input name="days" type="number" min={1} max={60} defaultValue={7} className="input w-24" /></div>}
              {note && <input name="ownerNote" placeholder={t("Alasan (opsional)")} className="input" />}
            </StateForm>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function AntarPerpusPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  if (!(await can("sirkulasi"))) return <NoAccess module="sirkulasi" />;
  const sp = await searchParams;
  const t = await getT();
  const tab = sp.tab === "masuk" || sp.tab === "cari" || sp.tab === "selesai" ? sp.tab : "keluar";
  const q = (sp.q ?? "").trim();
  const [{ interloans: active, xb }, { interloans: done }] = await Promise.all([getInterloans(undefined, "ACTIVE"), getInterloans(undefined, "DONE")]);
  const keluar = active.filter((r) => r.role === "requester");
  const masuk = active.filter((r) => r.role === "owner");
  const hits = tab === "cari" && q ? (await searchInterloanTitles(q)).results.slice(0, 8) : [];
  const lenders = await Promise.all(hits.map((h) => findLenders(h.id).then((x) => x.libraries)));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("xb.title")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {t("Anggota meminta judul yang tak ada di sini; perpus pemilik menyetujui dan mengirim, kita serahkan ke anggota, lalu dikirim balik.")}
          {xb.lend ? <> <span dangerouslySetInnerHTML={{ __html: t("Perpusmu <b>terbuka</b> untuk dipinjam ({n} hari).", { n: xb.loanDays }) }} /></> : <> <span dangerouslySetInnerHTML={{ __html: t("Perpusmu <b>belum</b> meminjamkan ke perpus lain — atur di") }} /> <Link href="/kelola/aturan" className="underline">{t("Aturan")}</Link>.</>}
        </p>
      </div>
      <nav className="flex flex-wrap gap-1 text-sm font-medium">
        {([["keluar", t("xb.tab.out", { n: keluar.length })], ["masuk", t("xb.tab.in", { n: masuk.length })], ["cari", t("xb.tab.search")], ["selesai", t("xb.tab.done")]] as const).map(([k, l]) => (
          <Link key={k} href={`/kelola/antarperpus?tab=${k}`} className="rounded-full border px-4 py-1.5" style={tab === k ? { background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" } : { borderColor: "var(--line)" }}>{l}</Link>
        ))}
      </nav>

      {tab === "keluar" && <div className="space-y-2">{keluar.map((r) => <Card key={r.id} r={r} t={t} />)}{keluar.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("xb.empty.out")}</p>}</div>}
      {tab === "masuk" && <div className="space-y-2">{masuk.map((r) => <Card key={r.id} r={r} t={t} />)}{masuk.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("xb.empty.in")}</p>}</div>}
      {tab === "selesai" && <ul className="space-y-1 text-sm">{done.map((r) => <li key={r.id} className="rounded-lg border px-3 py-2" style={{ borderColor: "var(--line)" }}><b>{r.title}</b> · {r.role === "requester" ? r.ownerName : r.requesterName} · {st(t, r.status)} · {tgl(r.completedAt)}</li>)}{done.length === 0 && <li style={{ color: "var(--muted)" }}>{t("xb.empty.done")}</li>}</ul>}

      {tab === "cari" && (
        <>
          <form className="flex gap-2" action="">
            <input type="hidden" name="tab" value="cari" />
            <input name="q" defaultValue={q} placeholder={t("Judul, penulis, atau ISBN")} className="input flex-1" />
            <button className="btn-primary" type="submit">{t("Cari")}</button>
          </form>
          {q && hits.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Tidak ada judul yang tersedia dari perpus yang membuka layanan ini.")}</p>}
          {hits.map((h, i) => (
            <div key={h.id} className="card !p-4 space-y-2">
              <p className="font-semibold">{h.title} <span className="text-xs font-normal" style={{ color: "var(--muted)" }}>· {h.authors}</span></p>
              {h.ownAvailable > 0 && <p className="text-xs" style={{ color: "var(--accent)" }}>{t("Perpusmu sendiri punya {n} eksemplar tersedia.", { n: h.ownAvailable })}</p>}
              {lenders[i].map((l) => (
                <div key={l.id} className="rounded-lg border p-3" style={{ borderColor: "var(--line)" }}>
                  <p className="text-sm"><b>{l.name}</b>{l.kecamatan ? ` · ${l.kecamatan}` : ""} · {l.available} tersedia</p>
                  <div className="mt-2">
                    <StateForm action={xbRequestAction} submit={t("xb.request")}>
                      <input type="hidden" name="biblioId" value={h.id} />
                      <input type="hidden" name="ownerLibraryId" value={l.id} />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div><label className="label">{t("xb.memberNo")}</label><input name="memberCode" required className="input" /></div>
                        <div><label className="label">{t("xb.note")}</label><input name="note" className="input" /></div>
                      </div>
                    </StateForm>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
