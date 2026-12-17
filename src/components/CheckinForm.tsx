"use client";

import { useState, useTransition } from "react";
import { checkinAction } from "@/app/kunjungan/actions";

export function CheckinForm({ initialToday }: { initialToday: number }) {
  const [busy, start] = useTransition();
  const [passport, setPassport] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [today, setToday] = useState(initialToday);
  const [result, setResult] = useState<{ name?: string; stamped?: boolean; already?: boolean; badges?: string[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submit = () => start(async () => {
    setErr(null); setResult(null);
    const r = await checkinAction({ passportNumber: passport.trim() || undefined, memberCode: code.trim() || undefined, name: name.trim() || undefined });
    if (r.error) { setErr(r.error); return; }
    setResult({ name: r.name, stamped: r.passport?.stamped, already: r.passport?.alreadyVisited, badges: r.passport?.newBadges ?? [] });
    if (typeof r.today === "number") setToday(r.today);
    setPassport(""); setCode(""); setName("");
  });

  return (
    <div className="card">
      <p className="mb-3 text-center text-sm" style={{ color: "var(--muted)" }}>Pengunjung hari ini: <b style={{ color: "var(--ink)" }}>{today}</b></p>

      {result && (
        <div className="mb-3 rounded-xl px-4 py-3 text-center" style={{ background: "color-mix(in srgb, var(--success) 12%, transparent)", color: "var(--success)" }}>
          <p>Selamat datang, {result.name}! 👋</p>
          {result.stamped && <p className="mt-1 text-sm">📗 Paspor kamu dicap untuk perpus ini!</p>}
          {result.already && <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Perpus ini sudah ada di paspormu.</p>}
          {result.badges && result.badges.length > 0 && <p className="mt-1 text-sm font-semibold">🏅 Badge baru: {result.badges.join(", ")}!</p>}
        </div>
      )}
      {err && <p className="mb-3 rounded-xl px-4 py-3 text-center text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{err}</p>}

      <div>
        <label className="label">Nomor Paspor Perpustakaan (LB-xxxxxx)</label>
        <input value={passport} onChange={(e) => setPassport(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), submit())} className="input font-mono" placeholder="LB-000123" autoFocus />
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Dapatkan paspormu di literasibandung.id — check-in di sini menambah cap & badge.</p>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer" style={{ color: "var(--muted)" }}>Belum punya paspor? Check-in tanpa paspor</summary>
        <div className="mt-2 space-y-2">
          <input value={code} onChange={(e) => setCode(e.target.value)} className="input font-mono" placeholder="Nomor anggota lokal (opsional)" />
          <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="atau nama tamu" />
        </div>
      </details>

      <button type="button" onClick={submit} disabled={busy} className="btn-primary mt-3 w-full">{busy ? "…" : "Check-in ✓"}</button>
    </div>
  );
}
