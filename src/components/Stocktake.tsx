"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StockTakeData } from "@/lib/hub";
import { useT } from "@/components/I18n";
import { scanStocktakeAction, finishStocktakeAction, cancelStocktakeAction } from "@/app/kelola/actions";

export function Stocktake({ initial }: { initial: StockTakeData }) {
  const tr = useT();
  const [data, setData] = useState(initial);
  const [busy, start] = useTransition();
  const [code, setCode] = useState("");
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  const a = data.active;
  if (!a) return null;
  const pct = a.total ? Math.round((a.found / a.total) * 100) : 0;

  const scan = () => start(async () => {
    if (!code.trim()) return;
    const r = await scanStocktakeAction(code.trim());
    if (r.error) setFlash({ ok: false, text: r.error });
    else { setData(r.data!); setFlash({ ok: true, text: tr("✓ {code} tercatat.", { code: code.trim() }) }); }
    setCode("");
  });

  return (
    <div className="space-y-4">
      <div className="card">
        <p className="font-bold">{a.name}</p>
        <div className="mt-2 h-2 rounded-full" style={{ background: "var(--line)" }}>
          <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: "var(--success)" }} />
        </div>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{tr("{f} / {t} ditemukan · {r} belum ({p}%)", { f: a.found, t: a.total, r: a.remaining, p: pct })}</p>

        <div className="mt-3">
          <label className="label">{tr("Scan barcode eksemplar")}</label>
          <div className="flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), scan())} className="input max-w-xs font-mono" autoFocus placeholder={tr("Scan / ketik barcode")} />
            <button type="button" onClick={scan} disabled={busy} className="btn-primary">{busy ? "…" : tr("Catat")}</button>
          </div>
          {flash && <p className="mt-1 text-sm" style={{ color: flash.ok ? "var(--success)" : "var(--danger)" }}>{flash.text}</p>}
        </div>
      </div>

      {a.missing.length > 0 && (
        <div className="card">
          <p className="mb-2 text-sm font-semibold">{tr("Belum ditemukan ({n})", { n: a.remaining })}</p>
          <ul className="max-h-64 space-y-1 overflow-auto text-sm">
            {a.missing.map((m, i) => (
              <li key={i}><span className="font-mono text-xs">{m.barcode}</span> · {m.title}</li>
            ))}
            {a.remaining > a.missing.length && <li style={{ color: "var(--muted)" }}>{tr("… dan {n} lagi", { n: a.remaining - a.missing.length })}</li>}
          </ul>
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" disabled={busy} className="btn-primary" onClick={() => { if (confirm(tr("Selesaikan? Eksemplar yang belum ditemukan akan ditandai HILANG."))) start(async () => { await finishStocktakeAction(); router.refresh(); }); }}>{tr("Selesai & tandai hilang")}</button>
        <button type="button" disabled={busy} className="btn-secondary" onClick={() => { if (confirm(tr("Batalkan sesi tanpa menandai hilang?"))) start(async () => { await cancelStocktakeAction(); router.refresh(); }); }}>{tr("Batalkan sesi")}</button>
      </div>
    </div>
  );
}
