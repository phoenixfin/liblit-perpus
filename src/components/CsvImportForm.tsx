"use client";
import { useActionState } from "react";
import { useT } from "@/components/I18n";

type FormState = { error?: string; message?: string };
type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export function CsvImportForm({ action }: { action: Action }) {
  const t = useT();
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="card space-y-3">
      <div>
        <label className="label" htmlFor="csv">{t("Berkas CSV")}</label>
        <input id="csv" name="file" type="file" accept=".csv,text/csv" required className="input" />
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
          {t("Header wajib memuat kolom")} <code>title</code>. {t("Kolom didukung:")} title, authors, isbn, publisher, pubPlace, publishYear, edition, gmd, collation, seriesTitle, language, classification, ddc, callNumber, subjects, tags, copies, collectionType, location.
        </p>
      </div>
      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state.message && <p className="whitespace-pre-line rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.message}</p>}
      <div className="flex gap-2">
        <button className="btn-secondary" type="submit" name="preview" value="1" disabled={pending}>{t("Pratinjau")}</button>
        <button className="btn-primary" type="submit" disabled={pending}>{pending ? t("Memproses…") : t("Impor CSV")}</button>
      </div>
    </form>
  );
}
