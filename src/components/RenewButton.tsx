"use client";

import { useState, useTransition } from "react";
import { renewOwnAction } from "@/app/akun/actions";

export function RenewButton({ loanId }: { loanId: string }) {
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="shrink-0">
      <button type="button" disabled={busy} className="btn-secondary !px-2 !py-0.5 text-xs" onClick={() => start(async () => {
        const r = await renewOwnAction(loanId);
        setMsg(r.ok ? "Diperpanjang ✓" : r.error || "Gagal");
      })}>{busy ? "…" : "Perpanjang"}</button>
      {msg && <span className="ml-2 text-xs" style={{ color: msg.includes("✓") ? "var(--success)" : "var(--danger)" }}>{msg}</span>}
    </span>
  );
}
