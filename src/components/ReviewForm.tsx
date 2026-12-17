"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { reviewAction } from "@/app/akun/actions";

export function ReviewForm({ biblioId, loggedIn }: { biblioId: string; loggedIn: boolean }) {
  const [busy, start] = useTransition();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!loggedIn) {
    return <p className="text-sm" style={{ color: "var(--muted)" }}><Link href="/akun" className="underline" style={{ color: "var(--accent)" }}>Masuk</Link> untuk memberi ulasan & rating.</p>;
  }
  return (
    <div className="card">
      <p className="mb-2 text-sm font-semibold">Tulis ulasanmu</p>
      <div className="mb-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)} className="text-2xl leading-none" style={{ color: n <= rating ? "#f5a623" : "var(--line)" }} aria-label={`${n} bintang`}>★</button>
        ))}
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} className="input" placeholder="Bagikan pendapatmu (opsional)…" />
      {msg && <p className="mt-2 text-sm" style={{ color: msg.ok ? "var(--success)" : "var(--danger)" }}>{msg.text}</p>}
      <button type="button" disabled={busy || (!rating && !body.trim())} className="btn-primary mt-2" onClick={() => start(async () => {
        const r = await reviewAction(biblioId, rating || null, body.trim());
        setMsg(r.ok ? { ok: true, text: "Terima kasih atas ulasanmu!" } : { ok: false, text: r.error || "Gagal." });
      })}>{busy ? "…" : "Kirim ulasan"}</button>
    </div>
  );
}

export function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return <span style={{ color: "#f5a623" }} aria-label={`${value.toFixed(1)} dari 5`}>{"★".repeat(full)}<span style={{ color: "var(--line)" }}>{"★".repeat(5 - full)}</span></span>;
}
