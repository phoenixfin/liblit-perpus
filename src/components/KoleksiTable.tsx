"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { CatalogItem, MastersData } from "@/lib/hub";
import { batchItemsAction } from "@/app/kelola/actions";
import { useT } from "@/components/I18n";

export function KoleksiTable({ items, masters }: { items: CatalogItem[]; masters: MastersData }) {
  const t = useT();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [coll, setColl] = useState("");
  const [loc, setLoc] = useState("");

  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allChecked = items.length > 0 && sel.size === items.length;
  const toggleAll = () => setSel(allChecked ? new Set() : new Set(items.map((i) => i.id)));

  const apply = (change: { collectionTypeId?: string; locationId?: string; del?: boolean }) =>
    start(async () => {
      const r = await batchItemsAction([...sel], change);
      if (r.error) setMsg(r.error);
      else { setMsg(t("{n} eksemplar diperbarui.", { n: r.affected ?? 0 })); setSel(new Set()); setColl(""); setLoc(""); }
    });

  return (
    <div>
      {sel.size > 0 && (
        <div className="sticky top-2 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border bg-[color:var(--surface)] p-3 shadow" style={{ borderColor: "var(--accent)" }}>
          <span className="text-sm font-semibold">{t("{n} dipilih:", { n: sel.size })}</span>
          <select value={coll} onChange={(e) => setColl(e.target.value)} className="input !w-auto !py-1 text-sm">
            <option value="">{t("Pindah tipe koleksi…")}</option>{masters.collectionTypes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button type="button" disabled={busy || !coll} className="btn-secondary !py-1 text-sm" onClick={() => apply({ collectionTypeId: coll })}>{t("Terapkan")}</button>
          <select value={loc} onChange={(e) => setLoc(e.target.value)} className="input !w-auto !py-1 text-sm">
            <option value="">{t("Pindah lokasi…")}</option>{masters.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <button type="button" disabled={busy || !loc} className="btn-secondary !py-1 text-sm" onClick={() => apply({ locationId: loc })}>{t("Terapkan")}</button>
          <button type="button" disabled={busy} className="!py-1 text-sm text-red-600" onClick={() => { if (confirm(t("Hapus {n} eksemplar?", { n: sel.size }))) apply({ del: true }); }}>{t("Hapus")}</button>
          <button type="button" className="!py-1 text-sm" style={{ color: "var(--muted)" }} onClick={() => setSel(new Set())}>{t("Batal")}</button>
        </div>
      )}
      {msg && <p className="mb-2 text-sm" style={{ color: "var(--success)" }}>{msg}</p>}

      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left" style={{ background: "var(--line)" }}>
              <th className="px-2 py-2"><input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label={t("Pilih semua")} /></th>
              <th className="px-3 py-2">{t("Judul")}</th><th className="px-3 py-2">{t("Barcode")}</th><th className="px-3 py-2">{t("Tipe / Lokasi")}</th><th className="px-3 py-2">{t("Status")}</th><th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} className="border-t" style={{ borderColor: "var(--line)", background: sel.has(it.id) ? "color-mix(in srgb, var(--accent) 8%, transparent)" : undefined }}>
                <td className="px-2 py-2"><input type="checkbox" checked={sel.has(it.id)} onChange={() => toggle(it.id)} aria-label={t("Pilih")} /></td>
                <td className="px-3 py-2"><div className="font-medium">{it.biblio.title}</div><div className="text-xs" style={{ color: "var(--muted)" }}>{it.biblio.authors || "—"}</div></td>
                <td className="px-3 py-2 font-mono text-xs">{it.barcode}</td>
                <td className="px-3 py-2 text-xs">{[it.collectionType, it.location || it.shelfLocation].filter(Boolean).join(" · ") || "—"}</td>
                <td className="px-3 py-2"><span className="chip" style={it.status === "TERSEDIA" ? { background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" } : { background: "var(--line)", color: "var(--muted)" }}>{it.status === "TERSEDIA" ? t("Tersedia") : it.status === "DIPINJAM" ? t("Dipinjam") : it.status}</span></td>
                <td className="px-3 py-2 text-right"><Link href={`/kelola/koleksi/${it.biblio.id}`} className="text-sm font-medium" style={{ color: "var(--accent)" }}>{t("Kelola →")}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
