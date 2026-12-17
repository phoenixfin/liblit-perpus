"use client";

import { useActionState } from "react";
import type { MastersData } from "@/lib/hub";
import { useT } from "@/components/I18n";

type FormState = { error?: string; message?: string };
type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export function MarcImportForm({ action, masters }: { action: Action; masters: MastersData }) {
  const t = useT();
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="card space-y-4">
      <div>
        <label className="label" htmlFor="file">{t("Berkas MARC (.mrc / .xml)")}</label>
        <input id="file" name="file" type="file" accept=".mrc,.marc,.xml,.marcxml" required className="input" />
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{t("Ekspor MARC dari SLiMS lama juga didukung (ISO2709 & MARCXML).")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="copies">{t("Eksemplar per judul")}</label>
          <input id="copies" name="copies" type="number" min={1} max={10} defaultValue={1} className="input" />
        </div>
        <div>
          <label className="label">{t("Tipe koleksi")}</label>
          <select name="collectionTypeId" className="input" defaultValue={masters.collectionTypes.find((c) => c.isDefault)?.id ?? ""}>
            <option value="">—</option>
            {masters.collectionTypes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{t("Lokasi")}</label>
          <select name="locationId" className="input" defaultValue="">
            <option value="">—</option>
            {masters.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </div>

      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state.message && <p className="whitespace-pre-line rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.message}</p>}

      <div className="flex gap-2">
        <button className="btn-secondary" type="submit" name="preview" value="1" disabled={pending}>{t("Pratinjau")}</button>
        <button className="btn-primary" type="submit" disabled={pending}>{pending ? t("Memproses…") : t("Impor sekarang")}</button>
      </div>
    </form>
  );
}
