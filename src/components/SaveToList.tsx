"use client";

import { useState, useTransition } from "react";
import { loadMyListsAction, myListAction } from "@/app/akun/actions";
import type { MyList } from "@/lib/hub";

// "Simpan ke daftar" di halaman buku: pilih daftar pribadi atau buat baru.
export function SaveToList({ biblioId }: { biblioId: string }) {
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<MyList[]>([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const reload = async () => { const r = await loadMyListsAction(biblioId); if (r.error) setMsg(r.error); else setLists(r.lists ?? []); };
  const toggle = (l: MyList) => start(async () => {
    const r = await myListAction(l.has ? "remove" : "add", { listId: l.id, biblioId });
    setMsg(r.error ?? (l.has ? "Dihapus dari daftar." : "Tersimpan ✓")); await reload();
  });
  const create = () => start(async () => {
    if (!name.trim()) return;
    const c = await myListAction("create", { title: name });
    if (c.error || !c.id) return setMsg(c.error ?? "Gagal.");
    await myListAction("add", { listId: c.id, biblioId });
    setName(""); setMsg("Daftar dibuat & buku tersimpan ✓"); await reload();
  });

  return (
    <div className="relative inline-block">
      <button type="button" className="btn-secondary" onClick={() => { setOpen(!open); if (!open) start(reload); }}>♡ Simpan ke daftar</button>
      {open && (
        <div className="absolute left-0 z-20 mt-2 w-64 rounded-xl border p-3 text-sm" style={{ background: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-md)" }}>
          {lists.length === 0 && <p className="mb-2 text-xs" style={{ color: "var(--muted)" }}>Belum punya daftar. Buat yang pertama:</p>}
          <ul className="mb-2 space-y-1">
            {lists.map((l) => (
              <li key={l.id}><label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={l.has} disabled={busy} onChange={() => toggle(l)} /> <span className="min-w-0 flex-1 truncate">{l.title}</span><span className="text-xs" style={{ color: "var(--muted)" }}>{l.count}</span></label></li>
            ))}
          </ul>
          <div className="flex gap-1.5"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Daftar baru…" className="input !py-1.5" /><button type="button" className="btn-primary !px-3 !py-1.5" disabled={busy} onClick={create}>+</button></div>
          {msg && <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>{msg}</p>}
        </div>
      )}
    </div>
  );
}
