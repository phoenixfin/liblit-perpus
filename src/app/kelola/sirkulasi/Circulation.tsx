"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { waLink } from "@/lib/wa";
import { searchMembersSite, loadSessionSite, checkoutSite, recallSite, returnSite, renewSite, cancelReserveSite, payFineSite, waiveFineSite, markLostSite, refundSite, guestCheckoutSite } from "../actions";
import type { MemberSession } from "@/lib/hub";
import { useT } from "@/components/I18n";

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
const tgl = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export function Circulation() {
  const tr = useT();
  const [tab, setTab] = useState<"transaksi" | "kembali">("transaksi");
  const [busy, start] = useTransition();
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [wa, setWa] = useState<string | null>(null);

  const [mq, setMq] = useState("");
  const [results, setResults] = useState<{ id: string; memberCode: string; name: string; memberType: string | null }[] | null>(null);
  const [session, setSession] = useState<MemberSession | null>(null);
  const [code, setCode] = useState("");
  const [onsite, setOnsite] = useState(false);
  const [rc, setRc] = useState("");

  const reload = async (id: string) => {
    const r = await loadSessionSite(id);
    if (r.session) setSession(r.session);
  };

  const find = () =>
    start(async () => {
      setFlash(null);
      const r = await searchMembersSite(mq.trim());
      if (r.error) return setFlash({ ok: false, text: r.error });
      if (r.members?.length === 1) { await reload(r.members[0].id); setResults(null); }
      else setResults(r.members ?? []);
    });

  const pick = (id: string) => start(async () => { await reload(id); setResults(null); });

  const doCheckout = (override = false) =>
    start(async () => {
      if (!session || !code.trim()) return;
      setFlash(null);
      const r = await checkoutSite(session.member.id, code.trim(), override, onsite);
      if (r.error) {
        if (r.blocked && confirm(tr("{err}\n\nTetap pinjamkan (override staf)?", { err: r.error }))) {
          const r2 = await checkoutSite(session.member.id, code.trim(), true, onsite);
          if (r2.error) return setFlash({ ok: false, text: r2.error });
          setFlash({ ok: true, text: tr("“{title}” dipinjam (override) — jatuh tempo {due}.", { title: r2.title ?? "", due: tgl(r2.dueDate!) }) });
          setCode(""); await reload(session.member.id);
          return;
        }
        setFlash({ ok: false, text: r.error });
      } else { setFlash({ ok: true, text: tr("“{title}” dipinjam — jatuh tempo {due}.", { title: r.title ?? "", due: tgl(r.dueDate!) }) }); setCode(""); await reload(session.member.id); }
    });

  const returnText = (r: { title?: string; fine?: number; holdFor?: { member: string; phone: string | null; title: string; expiresAt: string } | null }) => {
    setWa(r.holdFor ? waLink(r.holdFor.phone, `Halo ${r.holdFor.member} 🎉\nBuku pesananmu "${r.holdFor.title}" sudah siap diambil. Mohon diambil sebelum ${tgl(r.holdFor.expiresAt)} ya!`) : null);
    return tr("“{title}” kembali{fine}", { title: r.title ?? "", fine: r.fine ? tr(" · denda {amt}", { amt: rupiah(r.fine) }) : tr(" · tepat waktu 🙌") }) + "." +
    (r.holdFor ? tr(" 📌 Taruh di rak hold untuk {member} (ambil sebelum {due}).", { member: r.holdFor.member, due: tgl(r.holdFor.expiresAt) }) : "");
  };

  const doLost = (barcode: string) =>
    start(async () => {
      if (!session) return;
      if (!confirm(tr("Tandai {barcode} HILANG dan tagihkan biaya ganti ke anggota ini?", { barcode }))) return;
      const r = await markLostSite(barcode);
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: tr("“{title}” ditandai hilang{charged}.", { title: r.title ?? "", charged: r.charged ? tr(" · ditagih {amt}", { amt: rupiah(r.charged) }) : "" }) }); await reload(session.member.id); }
    });

  const [guest, setGuest] = useState({ name: "", code: "" });
  const doGuest = () =>
    start(async () => {
      if (!guest.name.trim() || !guest.code.trim()) return;
      setFlash(null);
      const r = await guestCheckoutSite(guest.name.trim(), guest.code.trim());
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: tr("“{title}” dipinjamkan ke {guest} — jatuh tempo {due}.", { title: r.title ?? "", guest: r.guest ?? "", due: tgl(r.dueDate!) }) }); setGuest({ name: "", code: "" }); }
    });

  const doRefund = () =>
    start(async () => {
      if (!session || !confirm(tr("Kembalikan uang kelebihan bayar {amt}?", { amt: rupiah(-session.fineBalance) }))) return;
      const r = await refundSite(session.member.id);
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: tr("Dikembalikan {amt}.", { amt: rupiah(r.refunded ?? 0) }) }); await reload(session.member.id); }
    });

  const doWaive = () =>
    start(async () => {
      if (!session || session.fineBalance <= 0) return;
      const raw = prompt(tr("Hapus/maafkan denda berapa? (maks {max})", { max: session.fineBalance }), String(session.fineBalance));
      if (!raw) return;
      const r = await waiveFineSite(session.member.id, Number(raw));
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: tr("Denda dihapus.") }); await reload(session.member.id); }
    });

  const doReturnInline = (barcode: string) =>
    start(async () => {
      if (!session) return;
      const r = await returnSite(barcode);
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: returnText(r) }); await reload(session.member.id); }
    });

  const doRenew = (loanId: string) =>
    start(async () => {
      if (!session) return;
      const r = await renewSite(loanId);
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: tr("Diperpanjang sampai {due}.", { due: tgl(r.dueDate!) }) }); await reload(session.member.id); }
    });

  const doRecall = (loanId: string) =>
    start(async () => {
      if (!session) return;
      const d = prompt(tr("Tarik kembali: peminjam diminta mengembalikan dalam berapa hari? (1–14)"), "3");
      if (!d) return;
      const r = await recallSite(loanId, Number(d));
      if (r.error) return setFlash({ ok: false, text: r.error });
      setWa(r.phone ? waLink(r.phone, `Halo ${r.name ?? ""} 🙏\nBuku "${r.title ?? ""}" dibutuhkan pembaca lain. Mohon dikembalikan paling lambat ${tgl(r.dueDate!)}. Terima kasih!`) : null);
      setFlash({ ok: true, text: tr("“{title}” ditarik kembali — jatuh tempo baru {due}.", { title: r.title ?? "", due: tgl(r.dueDate!) }) });
      await reload(session.member.id);
    });

  const doCancelReserve = (reserveId: string) =>
    start(async () => { if (!session) return; await cancelReserveSite(reserveId); await reload(session.member.id); });

  const doPay = () =>
    start(async () => {
      if (!session || session.fineBalance <= 0) return;
      const raw = prompt(tr("Bayar berapa? (saldo {bal})", { bal: session.fineBalance }), String(session.fineBalance));
      const amt = Number(raw);
      if (!raw || !(amt > 0)) return;
      const r = await payFineSite(session.member.id, Math.min(amt, session.fineBalance));
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: r.balance && r.balance > 0 ? tr("Dibayar. Sisa {amt}.", { amt: rupiah(r.balance) }) : tr("Denda lunas.") }); await reload(session.member.id); }
    });

  const doQuickReturn = () =>
    start(async () => {
      if (!rc.trim()) return;
      setFlash(null);
      const r = await returnSite(rc.trim());
      if (r.error) setFlash({ ok: false, text: r.error });
      else { setFlash({ ok: true, text: returnText(r) }); setRc(""); }
    });

  return (
    <div className="card">
      <div className="flex rounded-full border p-0.5 text-sm font-semibold" style={{ borderColor: "var(--line)" }}>
        {(["transaksi", "kembali"] as const).map((k) => (
          <button key={k} type="button" onClick={() => { setTab(k); setFlash(null); }} className="flex-1 rounded-full px-4 py-2"
            style={tab === k ? { background: "var(--primary)", color: "#fff" } : { color: "var(--muted)" }}>
            {k === "transaksi" ? tr("🧾 Transaksi anggota") : tr("📥 Kembali cepat")}
          </button>
        ))}
      </div>

      {flash && (
        <p className="mt-4 rounded-xl px-4 py-3 text-sm" style={flash.ok
          ? { background: "color-mix(in srgb, var(--success) 12%, transparent)", color: "var(--success)" }
          : { background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>
          {flash.text}
        </p>
      )}

      {wa && (
        <p className="mt-2 text-sm"><a href={wa} target="_blank" rel="noreferrer" className="underline" style={{ color: "var(--accent)" }}>{tr("Kabari pemesan via WhatsApp 💬")}</a></p>
      )}

      {tab === "transaksi" && (
        <div className="mt-4 space-y-4">
          {!session ? (
            <div className="space-y-5">
              <div className="rounded-xl border p-3" style={{ borderColor: "var(--line)" }}>
                <p className="mb-2 text-sm font-semibold">{tr("Pinjamkan tanpa keanggotaan (tamu)")}</p>
                <div className="flex flex-wrap gap-2">
                  <input value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} placeholder={tr("Nama peminjam")} className="input max-w-48" />
                  <input value={guest.code} onChange={(e) => setGuest({ ...guest, code: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), doGuest())} placeholder={tr("Barcode buku")} className="input max-w-48 font-mono" />
                  <button type="button" onClick={doGuest} disabled={busy} className="btn-secondary">{tr("Pinjamkan")}</button>
                </div>
                <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{tr("Tanpa kuota & denda. Kembalikan lewat tab “Kembali cepat”.")}</p>
              </div>
              <div>
              <label className="label">{tr("Cari anggota (nomor / nama / email)")}</label>
              <div className="flex gap-2">
                <input value={mq} onChange={(e) => setMq(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), find())} className="input max-w-sm" placeholder={tr("Nomor anggota atau nama")} autoFocus />
                <button type="button" onClick={find} disabled={busy} className="btn-primary">{busy ? "…" : tr("Cari")}</button>
              </div>
              {results && (
                <ul className="mt-2 space-y-1">
                  {results.length === 0 && <li className="text-sm" style={{ color: "var(--muted)" }}>{tr("Tak ada anggota cocok.")}</li>}
                  {results.map((m) => (
                    <li key={m.id}>
                      <button type="button" onClick={() => pick(m.id)} className="w-full rounded-xl border px-4 py-2 text-left text-sm hover:opacity-80" style={{ borderColor: "var(--line)" }}>
                        <b>{m.name}</b> <span className="font-mono text-xs">· {m.memberCode}</span>{m.memberType ? ` · ${m.memberType}` : ""}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              </div>
            </div>
          ) : (
            <>
              {/* Kartu anggota */}
              <div className="rounded-xl border p-4" style={{ borderColor: "var(--line)" }}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold">{session.member.name} <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>{session.member.memberCode}</span></p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {tr("{n} pinjaman aktif", { n: session.loans.length })}
                      {session.fineBalance > 0 && <> · <span style={{ color: "var(--danger)" }}>{tr("denda {amt}", { amt: rupiah(session.fineBalance) })}</span></>}
                    </p>
                    {session.member.staffAlert && <p className="mt-2 rounded-lg px-3 py-2 text-sm" style={{ background: "color-mix(in srgb, var(--accent) 15%, transparent)" }}>📝 {session.member.staffAlert}</p>}
                    {session.member.blockedReason && <p className="mt-2 rounded-lg px-3 py-2 text-sm font-medium" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>⛔ {session.member.blockedReason}</p>}
                    {session.member.expired && <span className="chip mt-1" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{tr("Kedaluwarsa")}</span>}
                    {session.member.isPending && <span className="chip mt-1" style={{ background: "var(--line)", color: "var(--muted)" }}>{tr("Menunggu verifikasi")}</span>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Link href={`/kelola/anggota/${session.member.id}/struk`} className="text-xs" style={{ color: "var(--accent)" }}>{tr("Cetak struk 🧾")}</Link>
                    <button type="button" onClick={() => { setSession(null); setMq(""); setResults(null); }} className="text-xs" style={{ color: "var(--muted)" }}>{tr("✕ ganti")}</button>
                  </div>
                </div>

                {/* Pinjam */}
                <div className="mt-4">
                  <label className="label">{tr("Scan barcode buku untuk dipinjamkan")}</label>
                  <div className="flex gap-2">
                    <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), doCheckout())} className="input max-w-sm font-mono" autoFocus />
                    <button type="button" onClick={() => doCheckout()} disabled={busy} className="btn-primary">{busy ? "…" : tr("Pinjamkan ✓")}</button>
                    <label className="flex items-center gap-1.5 text-xs" style={{ color: "var(--muted)" }}><input type="checkbox" checked={onsite} onChange={(e) => setOnsite(e.target.checked)} /> {tr("Baca di tempat (kembali hari ini)")}</label>
                  </div>
                </div>
              </div>

              {/* Pinjaman aktif */}
              {session.loans.length > 0 && (
                <div>
                  <p className="mb-1 text-sm font-semibold">{tr("Sedang dipinjam")}</p>
                  <ul className="space-y-1">
                    {session.loans.map((l) => (
                      <li key={l.loanId} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                        <span className="min-w-0">
                          <span className="font-medium">{l.title}</span> <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>{l.barcode}</span>
                          <span className="block text-xs" style={{ color: l.overdue ? "var(--danger)" : "var(--muted)" }}>
                            {tr("Jatuh tempo {due}", { due: tgl(l.dueDate) })}{l.overdue ? tr(" · telat {n} hari", { n: l.lateDays }) : ""}{l.renewCount ? tr(" · diperpanjang {n}×", { n: l.renewCount }) : ""}{l.onsite ? tr(" · baca di tempat") : ""}{l.recalled ? tr(" · ditarik kembali") : ""}
                          </span>
                        </span>
                        <span className="flex shrink-0 gap-1">
                          <button type="button" onClick={() => doRenew(l.loanId)} disabled={busy || l.onsite || l.recalled} className="btn-secondary !px-2 !py-1 text-xs">{tr("Perpanjang")}</button>
                          {!l.onsite && !l.recalled && <button type="button" onClick={() => doRecall(l.loanId)} disabled={busy} className="btn-secondary !px-2 !py-1 text-xs">{tr("Tarik")}</button>}
                          <button type="button" onClick={() => doReturnInline(l.barcode)} disabled={busy} className="btn-secondary !px-2 !py-1 text-xs">{tr("Kembalikan")}</button>
                          <button type="button" onClick={() => doLost(l.barcode)} disabled={busy} className="!px-2 !py-1 text-xs text-red-600">{tr("Hilang")}</button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Reservasi */}
              {session.reserves.length > 0 && (
                <div>
                  <p className="mb-1 text-sm font-semibold">{tr("Reservasi")}</p>
                  <ul className="space-y-1">
                    {session.reserves.map((r) => (
                      <li key={r.reserveId} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                        <span>{r.title} <span className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>{r.status === "READY" ? tr("Siap diambil{until}", { until: r.expiresAt ? tr(" s/d {due}", { due: tgl(r.expiresAt) }) : "" }) : tr("Menunggu")}</span></span>
                        <button type="button" onClick={() => doCancelReserve(r.reserveId)} disabled={busy} className="text-xs text-red-600">{tr("Batal")}</button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {session.fineBalance < 0 && (
                <div className="flex items-center justify-between rounded-xl border p-3" style={{ borderColor: "var(--line)" }}>
                  <span className="text-sm font-semibold" style={{ color: "var(--success)" }}>{tr("Kelebihan bayar: {amt}", { amt: rupiah(-session.fineBalance) })}</span>
                  <button type="button" onClick={doRefund} disabled={busy} className="btn-secondary !px-3 !py-1 text-xs">{tr("Kembalikan uang")}</button>
                </div>
              )}

              {/* Denda */}
              {session.fineBalance > 0 && (
                <div className="rounded-xl border p-3" style={{ borderColor: "var(--line)" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold" style={{ color: "var(--danger)" }}>{tr("Total denda: {amt}", { amt: rupiah(session.fineBalance) })}</span>
                    <span className="flex gap-1">
                      <button type="button" onClick={doWaive} disabled={busy} className="btn-secondary !px-3 !py-1 text-xs">{tr("Hapus denda")}</button>
                      <button type="button" onClick={doPay} disabled={busy} className="btn-primary !px-3 !py-1 text-xs">{tr("Bayar")}</button>
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === "kembali" && (
        <div className="mt-4">
          <label className="label">{tr("Scan barcode buku (tanpa cari anggota)")}</label>
          <div className="flex gap-2">
            <input value={rc} onChange={(e) => setRc(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), doQuickReturn())} className="input max-w-sm font-mono" autoFocus />
            <button type="button" onClick={doQuickReturn} disabled={busy} className="btn-primary">{busy ? "…" : tr("Terima ✓")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
