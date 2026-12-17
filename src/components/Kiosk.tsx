"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { kioskAction } from "@/app/kiosk/actions";
import type { MemberSession } from "@/lib/hub";

const IDLE_MS = 60_000; // otomatis keluar bila tak ada aktivitas (keamanan di perangkat bersama)
const tgl = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");

export function Kiosk() {
  const [busy, start] = useTransition();
  const [creds, setCreds] = useState<{ code: string; pin: string } | null>(null);
  const [form, setForm] = useState({ code: "", pin: "" });
  const [session, setSession] = useState<MemberSession | null>(null);
  const [scan, setScan] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanRef = useRef<HTMLInputElement>(null);

  const logout = useCallback(() => { setCreds(null); setSession(null); setForm({ code: "", pin: "" }); setScan(""); }, []);
  const touch = useCallback(() => {
    if (idle.current) clearTimeout(idle.current);
    idle.current = setTimeout(() => { logout(); setMsg({ ok: true, text: "Sesi berakhir otomatis. Sampai jumpa! 👋" }); }, IDLE_MS);
  }, [logout]);
  useEffect(() => () => { if (idle.current) clearTimeout(idle.current); }, []);

  const login = () => start(async () => {
    setMsg(null);
    const r = await kioskAction(form.code.trim(), form.pin, "status");
    if (r.error || !r.member) return setMsg({ ok: false, text: r.error ?? "Gagal masuk." });
    setCreds({ code: form.code.trim(), pin: form.pin });
    setSession(r as MemberSession);
    touch();
    setTimeout(() => scanRef.current?.focus(), 50);
  });

  const refresh = async (c: { code: string; pin: string }) => {
    const r = await kioskAction(c.code, c.pin, "status");
    if (r.member) setSession(r as MemberSession);
  };

  const checkout = () => start(async () => {
    if (!creds || !scan.trim()) return;
    touch();
    const r = await kioskAction(creds.code, creds.pin, "checkout", scan.trim());
    if (r.error) setMsg({ ok: false, text: r.error });
    else { setMsg({ ok: true, text: `“${r.title}” berhasil dipinjam. Jatuh tempo ${tgl(r.dueDate!)}. Selamat membaca! 📖` }); setScan(""); await refresh(creds); }
    scanRef.current?.focus();
  });

  const renew = (loanId: string) => start(async () => {
    if (!creds) return;
    touch();
    const r = await kioskAction(creds.code, creds.pin, "renew", loanId);
    if (r.error) setMsg({ ok: false, text: r.error });
    else { setMsg({ ok: true, text: `Diperpanjang sampai ${tgl(r.dueDate!)}.` }); await refresh(creds); }
  });

  const banner = msg && (
    <p className="mt-4 rounded-2xl px-5 py-4 text-center text-base" role="status" style={msg.ok
      ? { background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" }
      : { background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{msg.text}</p>
  );

  if (!session) {
    return (
      <div className="card mt-6">
        <div className="space-y-3">
          <div><label className="label">Nomor anggota</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="input !py-3 text-lg font-mono" autoFocus autoComplete="off" /></div>
          <div><label className="label">PIN</label><input type="password" inputMode="numeric" value={form.pin} onChange={(e) => setForm({ ...form, pin: e.target.value })} onKeyDown={(e) => e.key === "Enter" && login()} className="input !py-3 text-lg" autoComplete="off" /></div>
          <button type="button" onClick={login} disabled={busy || !form.code || !form.pin} className="btn-primary w-full !py-3 text-lg">{busy ? "…" : "Masuk"}</button>
        </div>
        {banner}
      </div>
    );
  }

  return (
    <div className="card mt-6 space-y-4" onClick={touch}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xl font-bold">Halo, {session.member.name}!</p>
          <p className="text-sm" style={{ color: "var(--muted)" }}>{session.loans.length} buku sedang dipinjam{session.fineBalance > 0 ? ` · denda ${rupiah(session.fineBalance)}` : ""}</p>
        </div>
        <button type="button" onClick={() => { logout(); setMsg({ ok: true, text: "Sampai jumpa! 👋" }); }} className="btn-secondary">Selesai</button>
      </div>

      {session.member.blockedReason && <p className="rounded-xl px-4 py-3 text-sm font-medium" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>⛔ {session.member.blockedReason} — silakan ke meja pustakawan.</p>}

      <div>
        <label className="label">Scan barcode buku</label>
        <div className="flex gap-2">
          <input ref={scanRef} value={scan} onChange={(e) => setScan(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), checkout())} className="input !py-3 text-lg font-mono" autoComplete="off" />
          <button type="button" onClick={checkout} disabled={busy || !scan.trim()} className="btn-primary !px-6 !py-3 text-lg">{busy ? "…" : "Pinjam"}</button>
        </div>
      </div>
      {banner}

      {session.loans.length > 0 && (
        <ul className="space-y-1">
          {session.loans.map((l) => (
            <li key={l.loanId} className="flex items-center justify-between gap-2 rounded-xl border px-4 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
              <span className="min-w-0"><b>{l.title}</b><span className="block text-xs" style={{ color: l.overdue ? "var(--danger)" : "var(--muted)" }}>Jatuh tempo {tgl(l.dueDate)}{l.overdue ? ` · telat ${l.lateDays} hari` : ""}</span></span>
              <button type="button" onClick={() => renew(l.loanId)} disabled={busy} className="btn-secondary !px-3 !py-1 text-xs">Perpanjang</button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-center text-xs" style={{ color: "var(--muted)" }}>Pengembalian buku: serahkan ke meja pustakawan.</p>
    </div>
  );
}
