"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { reserveOwnAction } from "@/app/akun/actions";

export function ReserveButton({ biblioId, loggedIn }: { biblioId: string; loggedIn: boolean }) {
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!loggedIn) {
    return <Link href="/akun" className="btn-secondary inline-block">Masuk untuk memesan</Link>;
  }
  return (
    <div>
      <button type="button" disabled={busy} className="btn-primary" onClick={() => start(async () => {
        const r = await reserveOwnAction(biblioId);
        setMsg(r.ok ? { ok: true, text: "Berhasil dipesan! Cek statusnya di Akun." } : { ok: false, text: r.error || "Gagal." });
      })}>{busy ? "…" : "Pesan buku ini"}</button>
      {msg && <p className="mt-2 text-sm" style={{ color: msg.ok ? "var(--success)" : "var(--danger)" }}>{msg.text}</p>}
    </div>
  );
}
