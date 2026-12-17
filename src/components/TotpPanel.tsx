"use client";

import { useActionState } from "react";
import { totpBeginAction, totpEnableAction, totpDisableAction, type TotpState } from "@/app/kelola/actions";

// Aktivasi 2FA: (1) buat rahasia → (2) pindai/ketik di aplikasi autentikator → (3) konfirmasi kode pertama → (4) simpan kode cadangan.
export function TotpPanel({ subject, on, t }: { subject: string; on: boolean; t: Record<string, string> }) {
  const [begin, beginAct, beginPending] = useActionState<TotpState, FormData>(totpBeginAction, {});
  const [enable, enableAct, enablePending] = useActionState<TotpState, FormData>(totpEnableAction, {});

  if (enable.recovery) {
    return (
      <div className="space-y-1 rounded-lg border p-3 text-sm" style={{ borderColor: "var(--line)" }}>
        <p className="font-semibold">{t.enabled}</p>
        <p className="text-xs" style={{ color: "var(--muted)" }}>{t.recoveryHint}</p>
        <p className="grid grid-cols-2 gap-1 font-mono text-xs">{enable.recovery.map((c) => <span key={c}>{c}</span>)}</p>
      </div>
    );
  }
  if (on) {
    return (
      <form action={totpDisableAction} className="flex items-center gap-2 text-xs">
        <input type="hidden" name="subject" value={subject} />
        <span className="chip" style={{ background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" }}>2FA {t.on}</span>
        <button className="text-red-600" type="submit">{t.disable}</button>
      </form>
    );
  }
  if (begin.secret) {
    return (
      <form action={enableAct} className="space-y-2 rounded-lg border p-3 text-sm" style={{ borderColor: "var(--line)" }}>
        <input type="hidden" name="subject" value={subject} />
        <p className="text-xs">{t.step1}</p>
        <p className="font-mono text-sm tracking-widest">{begin.secret.match(/.{1,4}/g)?.join(" ")}</p>
        <a href={begin.uri} className="text-xs underline">{t.openApp}</a>
        <div className="flex items-end gap-2">
          <div><label className="label">{t.code}</label><input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} className="input w-32 font-mono" required /></div>
          <button className="btn-primary" type="submit" disabled={enablePending}>{t.confirm}</button>
        </div>
        {enable.error && <p className="text-xs" style={{ color: "var(--danger)" }}>{enable.error}</p>}
      </form>
    );
  }
  return (
    <form action={beginAct} className="flex items-center gap-2 text-xs">
      <input type="hidden" name="subject" value={subject} />
      <span style={{ color: "var(--muted)" }}>2FA {t.off}</span>
      <button className="btn-secondary !px-2 !py-0.5" type="submit" disabled={beginPending}>{t.enable}</button>
      {begin.error && <span style={{ color: "var(--danger)" }}>{begin.error}</span>}
    </form>
  );
}
