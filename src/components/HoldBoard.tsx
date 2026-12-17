"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { holdOpSite } from "@/app/kelola/actions";
import type { HoldRow } from "@/lib/hub";
import { useT } from "@/components/I18n";

const tgl = (s: string | null) => (s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "—");

export function HoldBoard({ holds }: { holds: HoldRow[] }) {
  const t = useT();
  const router = useRouter();
  const [busy, start] = useTransition();
  const run = (op: Parameters<typeof holdOpSite>[0], id?: string) =>
    start(async () => { await holdOpSite(op, id); router.refresh(); });

  const ready = holds.filter((h) => h.status === "READY");
  const waiting = holds.filter((h) => h.status === "WAITING");

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">{t("Siap diambil ({n})", { n: ready.length })}</h2>
          <button type="button" disabled={busy} onClick={() => run("expire")} className="btn-secondary !px-3 !py-1 text-xs">{t("Bersihkan yang kedaluwarsa")}</button>
        </div>
        {ready.length === 0 ? <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Tidak ada buku di rak hold.")}</p> : (
          <ul className="space-y-1">
            {ready.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                <span className="min-w-0">
                  <b>{h.title}</b> <span className="font-mono text-xs" style={{ color: "var(--muted)" }}>{h.barcode}{h.shelf ? ` · ${h.shelf}` : ""}</span>
                  <span className="block text-xs" style={{ color: "var(--muted)" }}>
                    {t("Untuk {member} ({code}){phone} · ambil sebelum {due}", { member: h.member, code: h.memberCode, phone: h.phone ? ` · ${h.phone}` : "", due: tgl(h.expiresAt) })}
                  </span>
                </span>
                <span className="flex gap-1">
                  <button type="button" disabled={busy} onClick={() => run("extend", h.id)} className="btn-secondary !px-2 !py-1 text-xs">{t("Perpanjang batas")}</button>
                  <button type="button" disabled={busy} onClick={() => { if (confirm(t("Batalkan hold ini? Buku diteruskan ke antrean berikut."))) run("cancel", h.id); }} className="text-xs text-red-600">{t("Batal")}</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-semibold">{t("Antrean menunggu ({n})", { n: waiting.length })}</h2>
        {waiting.length === 0 ? <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Tidak ada antrean.")}</p> : (
          <ul className="space-y-1">
            {waiting.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--line)" }}>
                <span className="min-w-0">
                  <span className="chip mr-2" style={{ background: "var(--line)", color: "var(--muted)" }}>#{h.position}</span>
                  <b>{h.title}</b>
                  <span className="block text-xs" style={{ color: "var(--muted)" }}>
                    {t("{member} ({code}) · dipesan {date}{prio}", { member: h.member, code: h.memberCode, date: tgl(h.reservedAt), prio: h.priority ? t(" · prioritas {p}", { p: `${h.priority > 0 ? "+" : ""}${h.priority}` }) : "" })}
                  </span>
                </span>
                <span className="flex gap-1">
                  <button type="button" disabled={busy} onClick={() => run("prioritize-up", h.id)} className="btn-secondary !px-2 !py-1 text-xs" title={t("Naikkan antrean")}>▲</button>
                  <button type="button" disabled={busy} onClick={() => run("prioritize-down", h.id)} className="btn-secondary !px-2 !py-1 text-xs" title={t("Turunkan antrean")}>▼</button>
                  <button type="button" disabled={busy} onClick={() => { if (confirm(t("Batalkan reservasi ini?"))) run("cancel", h.id); }} className="text-xs text-red-600">{t("Batal")}</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
