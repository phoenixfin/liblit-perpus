"use client";

import { useActionState, useState, useRef, useEffect, useTransition } from "react";
import { useT } from "@/components/I18n";
import type { MastersData, IsbnMeta } from "@/lib/hub";
import type { CatalogConfig, StandardFieldKey } from "@/lib/types";
import { AUTHOR_TYPES, AUTHOR_ROLES, SUBJECT_TYPES, RDA_CONTENT, RDA_MEDIA, RDA_CARRIER, LANGUAGES, GMD_LIST, MEDIA_PRESETS } from "@/lib/types";

type FormState = { error?: string; message?: string };
type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
type SearchFn = (kind: string, q: string) => Promise<{ id: string; name: string; type?: string }[]>;
type LookupFn = (isbn: string) => Promise<{ meta?: IsbnMeta; error?: string }>;

export type BiblioInitial = {
  biblioId?: string;
  title?: string; subtitle?: string; sor?: string; isbn?: string; edition?: string;
  publisher?: string; pubPlace?: string; publishYear?: number | null; collation?: string;
  seriesTitle?: string; language?: string; gmd?: string; contentType?: string; mediaType?: string;
  carrierType?: string; frequency?: string; genre?: string; ddc?: string; classification?: string;
  callNumber?: string; description?: string; specDetail?: string; coverUrl?: string; isLocalIndie?: boolean; tags?: string; mediaData?: string;
  authorList?: { name: string; type: string; role: number }[];
  topicList?: { name: string; type: string }[];
};

function AuthorityInput({ kind, value, onChange, search, placeholder }: {
  kind: string; value: string; onChange: (v: string) => void; search: SearchFn; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<{ id: string; name: string }[]>([]);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (t.current) clearTimeout(t.current); }, []);
  function onType(v: string) {
    onChange(v);
    if (t.current) clearTimeout(t.current);
    if (v.trim().length < 2) { setResults([]); setOpen(false); return; }
    t.current = setTimeout(async () => { const r = await search(kind, v); setResults(r); setOpen(r.length > 0); }, 250);
  }
  return (
    <div className="relative">
      <input className="input" value={value} placeholder={placeholder} onChange={(e) => onType(e.target.value)}
        onFocus={() => results.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} autoComplete="off" />
      {open && (
        <ul className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-lg border bg-[color:var(--surface)] shadow-lg" style={{ borderColor: "var(--line)" }}>
          {results.map((r) => (
            <li key={r.id}><button type="button" className="block w-full px-3 py-1.5 text-left text-sm hover:bg-[color:var(--line)]"
              onMouseDown={(e) => { e.preventDefault(); onChange(r.name); setOpen(false); }}>{r.name}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BiblioForm({ action, masters, config, search, lookup, mode = "add", initial }: {
  action: Action; masters: MastersData; config: CatalogConfig; search: SearchFn; lookup?: LookupFn;
  mode?: "add" | "edit"; initial?: BiblioInitial;
}) {
  const tr = useT();
  const [state, formAction, pending] = useActionState(action, {});
  // fields yang bisa diisi-otomatis dari ISBN → controlled
  const [f, setF] = useState<Record<string, string>>({
    title: initial?.title ?? "", subtitle: initial?.subtitle ?? "", sor: initial?.sor ?? "", isbn: initial?.isbn ?? "",
    edition: initial?.edition ?? "", publisher: initial?.publisher ?? "", pubPlace: initial?.pubPlace ?? "",
    publishYear: initial?.publishYear?.toString() ?? "", collation: initial?.collation ?? "",
    description: initial?.description ?? "", coverUrl: initial?.coverUrl ?? "", gmd: initial?.gmd ?? "Buku",
  });
  const set = (k: string) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  // field khas media (per GMD)
  const [md, setMd] = useState<Record<string, string>>(() => { try { return initial?.mediaData ? JSON.parse(initial.mediaData) : {}; } catch { return {}; } });
  const preset = MEDIA_PRESETS[f.gmd] ?? [];
  const mediaJson = JSON.stringify(Object.fromEntries(preset.map((p) => [p.key, md[p.key] ?? ""]).filter(([, v]) => v)));
  const [authors, setAuthors] = useState(initial?.authorList?.length ? initial.authorList.map((a) => ({ name: a.name, authType: a.type, role: a.role })) : [{ name: "", authType: "p", role: 1 }]);
  const [subjects, setSubjects] = useState(initial?.topicList?.length ? initial.topicList.map((s) => ({ name: s.name, topicType: s.type })) : [{ name: "", topicType: "t" }]);

  const [isbnBusy, startIsbn] = useTransition();
  const [isbnMsg, setIsbnMsg] = useState<string | null>(null);
  const againRef = useRef(false);
  const isbnRef = useRef<HTMLInputElement>(null);

  // "Simpan & tambah lagi": setelah simpan sukses, kosongkan form & fokus ISBN.
  useEffect(() => {
    if (state.message && againRef.current) {
      setF((s) => ({ title: "", subtitle: "", sor: "", isbn: "", edition: "", publisher: "", pubPlace: "", publishYear: "", collation: "", description: "", coverUrl: "", gmd: s.gmd }));
      setAuthors([{ name: "", authType: "p", role: 1 }]);
      setSubjects([{ name: "", topicType: "t" }]);
      setMd({});
      setIsbnMsg(null);
      againRef.current = false;
      isbnRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.message]);
  const doLookup = () => {
    if (!lookup || !f.isbn.trim()) return;
    startIsbn(async () => {
      setIsbnMsg(null);
      const r = await lookup(f.isbn.trim());
      if (r.error || !r.meta) { setIsbnMsg(r.error || tr("Tidak ditemukan.")); return; }
      const m = r.meta;
      setF((s) => ({
        ...s,
        title: m.title ?? s.title, subtitle: m.subtitle ?? s.subtitle, publisher: m.publisher ?? s.publisher,
        pubPlace: m.pubPlace ?? s.pubPlace, publishYear: m.publishYear?.toString() ?? s.publishYear,
        collation: m.collation ?? s.collation, description: m.description ?? s.description, coverUrl: m.coverUrl ?? s.coverUrl,
      }));
      if (m.authors) setAuthors(m.authors.split(";").map((n, i) => ({ name: n.trim(), authType: "p", role: i === 0 ? 1 : 2 })).filter((a) => a.name));
      if (m.subjects) setSubjects(m.subjects.split(";").map((n) => ({ name: n.trim(), topicType: "t" })).filter((s) => s.name));
      setIsbnMsg(tr("Terisi dari {src} ✓ — periksa & lengkapi.", { src: m.source ?? tr("sumber terbuka") }));
    });
  };

  const show = (k: StandardFieldKey) => config.standard[k]?.show ?? true;
  const req = (k: StandardFieldKey) => config.standard[k]?.required ?? false;
  const gmds = masters.gmds.length ? masters.gmds : GMD_LIST;
  const cleanAuthors = authors.filter((a) => a.name.trim());
  const cleanSubjects = subjects.filter((s) => s.name.trim());

  return (
    <form action={formAction} className="space-y-6">
      {mode === "edit" && <input type="hidden" name="biblioId" value={initial?.biblioId ?? ""} />}
      <input type="hidden" name="authorsJson" value={JSON.stringify(cleanAuthors)} />
      <input type="hidden" name="subjectsJson" value={JSON.stringify(cleanSubjects)} />
      <input type="hidden" name="mediaDataJson" value={mediaJson} />

      {/* Isian otomatis ISBN (gaya scan-to-add) */}
      {lookup && (
        <div className="rounded-xl border-2 border-dashed p-3" style={{ borderColor: "var(--accent)" }}>
          <label className="label" htmlFor="isbnLookup">{tr("⚡ Isi otomatis dari ISBN")}</label>
          <div className="flex gap-2">
            <input id="isbnLookup" ref={isbnRef} className="input font-mono" value={f.isbn} onChange={(e) => set("isbn")(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), doLookup())} placeholder={tr("Scan / ketik ISBN lalu Enter")} />
            <button type="button" onClick={doLookup} disabled={isbnBusy} className="btn-primary shrink-0">{isbnBusy ? "…" : tr("Ambil data")}</button>
          </div>
          {isbnMsg && <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{isbnMsg}</p>}
        </div>
      )}

      <fieldset className="card space-y-3">
        <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Judul")}</legend>
        <div>
          <label className="label" htmlFor="title">{tr("Judul *")}</label>
          <textarea id="title" name="title" required rows={2} className="input" value={f.title} onChange={(e) => set("title")(e.target.value)} placeholder={tr("Judul utama : anak judul")} />
        </div>
        {show("subtitle") && <CField label="Anak judul" name="subtitle" value={f.subtitle} onChange={set("subtitle")} req={req("subtitle")} />}
        {show("sor") && <CField label="Pernyataan tanggung jawab" name="sor" value={f.sor} onChange={set("sor")} req={req("sor")} placeholder="oleh …; diedit …" />}
        {show("edition") && <CField label="Edisi" name="edition" value={f.edition} onChange={set("edition")} req={req("edition")} placeholder="Cetakan ke-2" />}
      </fieldset>

      <fieldset className="card space-y-3">
        <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Pengarang")}</legend>
        {authors.map((a, i) => (
          <div key={i} className="flex flex-wrap items-start gap-2">
            <div className="min-w-[12rem] flex-1"><AuthorityInput kind="author" value={a.name} search={search} placeholder={tr("Nama pengarang")}
              onChange={(v) => setAuthors((xs) => xs.map((x, j) => (j === i ? { ...x, name: v } : x)))} /></div>
            <select className="input !w-auto" value={a.authType} onChange={(e) => setAuthors((xs) => xs.map((x, j) => (j === i ? { ...x, authType: e.target.value } : x)))}>
              {AUTHOR_TYPES.map((o) => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}</select>
            <select className="input !w-auto" value={a.role} onChange={(e) => setAuthors((xs) => xs.map((x, j) => (j === i ? { ...x, role: Number(e.target.value) } : x)))}>
              {AUTHOR_ROLES.map((r) => <option key={r.value} value={r.value}>{tr(r.label)}</option>)}</select>
            <button type="button" className="btn-secondary !px-3" onClick={() => setAuthors((xs) => xs.filter((_, j) => j !== i))} aria-label={tr("Hapus")}>✕</button>
          </div>
        ))}
        <button type="button" className="btn-secondary" onClick={() => setAuthors((xs) => [...xs, { name: "", authType: "p", role: 2 }])}>{tr("+ Pengarang")}</button>
      </fieldset>

      <fieldset className="card grid gap-3 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Penerbitan")}</legend>
        {show("isbn") && <CField label="ISBN/ISSN" name="isbn" value={f.isbn} onChange={set("isbn")} req={req("isbn")} />}
        {show("publisher") && <div><label className="label">{tr("Penerbit")}{req("publisher") ? " *" : ""}</label>
          <input type="hidden" name="publisher" value={f.publisher} /><AuthorityInput kind="publisher" value={f.publisher} onChange={set("publisher")} search={search} /></div>}
        {show("pubPlace") && <div><label className="label">{tr("Tempat terbit")}{req("pubPlace") ? " *" : ""}</label>
          <input type="hidden" name="pubPlace" value={f.pubPlace} /><AuthorityInput kind="place" value={f.pubPlace} onChange={set("pubPlace")} search={search} /></div>}
        {show("publishYear") && <CField label="Tahun terbit" name="publishYear" value={f.publishYear} onChange={set("publishYear")} req={req("publishYear")} placeholder="2021" />}
        {show("gmd") && <div><label className="label">{tr("Jenis media (GMD)")}{req("gmd") ? " *" : ""}</label>
          <select name="gmd" className="input" value={f.gmd} onChange={(e) => set("gmd")(e.target.value)}>{gmds.map((g) => <option key={g} value={g}>{g}</option>)}</select></div>}
        {show("frequency") && <Field label="Frekuensi (berkala)" name="frequency" def={initial?.frequency} req={req("frequency")} placeholder="Bulanan" />}
      </fieldset>

      <fieldset className="card grid gap-3 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Deskripsi fisik")}</legend>
        {show("collation") && <CField label="Kolasi" name="collation" value={f.collation} onChange={set("collation")} req={req("collation")} placeholder="xiv, 320 hlm; 21 cm" />}
        {show("seriesTitle") && <Field label="Judul seri" name="seriesTitle" def={initial?.seriesTitle} req={req("seriesTitle")} />}
        {show("language") && <div><label className="label">{tr("Bahasa")}{req("language") ? " *" : ""}</label>
          <select name="language" className="input" defaultValue={initial?.language ?? "id"}>{LANGUAGES.map((l) => <option key={l.value} value={l.value}>{tr(l.label)}</option>)}</select></div>}
        {show("contentType") && <SelectFree label="Tipe konten (RDA)" name="contentType" def={initial?.contentType} options={RDA_CONTENT} />}
        {show("mediaType") && <SelectFree label="Tipe media (RDA)" name="mediaType" def={initial?.mediaType} options={RDA_MEDIA} />}
        {show("carrierType") && <SelectFree label="Tipe wadah (RDA)" name="carrierType" def={initial?.carrierType} options={RDA_CARRIER} />}
      </fieldset>

      {/* Field khas media (muncul menyesuaikan GMD, gaya Libib multi-media) */}
      {preset.length > 0 && (
        <fieldset className="card grid gap-3 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Detail {gmd}", { gmd: f.gmd })}</legend>
          {preset.map((p) => (
            <div key={p.key}>
              <label className="label">{tr(p.label)}</label>
              <input className="input" value={md[p.key] ?? ""} onChange={(e) => setMd((s) => ({ ...s, [p.key]: e.target.value }))} />
            </div>
          ))}
        </fieldset>
      )}

      <fieldset className="card space-y-3">
        <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Subjek & klasifikasi")}</legend>
        {subjects.map((s, i) => (
          <div key={i} className="flex flex-wrap items-start gap-2">
            <div className="min-w-[12rem] flex-1"><AuthorityInput kind="topic" value={s.name} search={search} placeholder={tr("Subjek")}
              onChange={(v) => setSubjects((xs) => xs.map((x, j) => (j === i ? { ...x, name: v } : x)))} /></div>
            <select className="input !w-auto" value={s.topicType} onChange={(e) => setSubjects((xs) => xs.map((x, j) => (j === i ? { ...x, topicType: e.target.value } : x)))}>
              {SUBJECT_TYPES.map((o) => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}</select>
            <button type="button" className="btn-secondary !px-3" onClick={() => setSubjects((xs) => xs.filter((_, j) => j !== i))} aria-label={tr("Hapus")}>✕</button>
          </div>
        ))}
        <button type="button" className="btn-secondary" onClick={() => setSubjects((xs) => [...xs, { name: "", topicType: "t" }])}>{tr("+ Subjek")}</button>
        <div className="grid gap-3 sm:grid-cols-3">
          {show("classification") && <Field label="Klasifikasi" name="classification" def={initial?.classification} req={req("classification")} placeholder="899.221" />}
          {show("ddc") && <Field label="DDC" name="ddc" def={initial?.ddc} req={req("ddc")} />}
          {show("callNumber") && <Field label="No. panggil" name="callNumber" def={initial?.callNumber} req={req("callNumber")} />}
          {show("genre") && <Field label="Genre" name="genre" def={initial?.genre} req={req("genre")} />}
        </div>
        <Field label="Tag (label bebas, pisah koma)" name="tags" def={initial?.tags} placeholder="mis. rekomendasi, bergambar, dwibahasa" />
      </fieldset>

      <fieldset className="card space-y-3">
        <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Catatan & sampul")}</legend>
        {show("description") && <div><label className="label" htmlFor="description">{tr("Abstrak/catatan")}{req("description") ? " *" : ""}</label>
          <textarea id="description" name="description" rows={3} className="input" value={f.description} onChange={(e) => set("description")(e.target.value)} /></div>}
        {show("specDetail") && <Field label="Info detail spesifik" name="specDetail" def={initial?.specDetail} req={req("specDetail")} placeholder="Skala peta, durasi" />}
        {show("coverUrl") && (
          <div className="flex gap-3">
            <div className="flex-1"><CField label="URL sampul" name="coverUrl" value={f.coverUrl} onChange={set("coverUrl")} req={req("coverUrl")} placeholder="https://…/cover.jpg" /></div>
            {f.coverUrl ? <CoverPreview url={f.coverUrl} /> : null}
          </div>
        )}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isLocalIndie" defaultChecked={initial?.isLocalIndie} /> {tr("Terbitan indie/lokal")}</label>
      </fieldset>

      {mode === "add" && (
        <fieldset className="card grid gap-3 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold" style={{ color: "var(--accent)" }}>{tr("Eksemplar")}</legend>
          <div><label className="label" htmlFor="copies">{tr("Jumlah eksemplar")}</label><input id="copies" name="copies" type="number" min={1} max={50} defaultValue={1} className="input" /></div>
          <MasterSelect label="Tipe koleksi" name="collectionTypeId" options={masters.collectionTypes} />
          <MasterSelect label="Lokasi/rak" name="locationId" options={masters.locations} />
          <MasterSelect label="Status eksemplar" name="itemStatusId" options={masters.itemStatuses} />
          <Field label="Lokasi rak (teks)" name="shelfLocation" />
          <div><label className="label" htmlFor="source">{tr("Sumber")}</label><select id="source" name="source" className="input" defaultValue={0}>
            <option value={0}>—</option><option value={1}>{tr("Beli")}</option><option value={2}>{tr("Hadiah/Hibah")}</option></select></div>
          <MasterSelect label="Pemasok" name="supplierId" options={masters.suppliers} />
          <div className="flex gap-2"><div className="flex-1"><Field label="Harga" name="price" placeholder="50000" /></div><div className="w-24"><Field label="Mata uang" name="priceCurrency" placeholder="Rp" /></div></div>
          {config.customFields.length > 0 && (
            <div className="sm:col-span-2 space-y-2 border-t pt-2" style={{ borderColor: "var(--line)" }}>
              <p className="text-xs font-semibold" style={{ color: "var(--muted)" }}>{tr("Field khusus perpus")}</p>
              {config.customFields.map((cf) => (
                <div key={cf.key}>
                  <input type="hidden" name="customkey" value={cf.key} />
                  <label className="label">{cf.label}</label>
                  {cf.type === "select" ? (
                    <select name={`custom_${cf.key}`} className="input"><option value="">—</option>{(cf.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}</select>
                  ) : <input name={`custom_${cf.key}`} type={cf.type === "number" ? "number" : "text"} className="input" />}
                </div>
              ))}
            </div>
          )}
        </fieldset>
      )}

      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state.message && <p className="whitespace-pre-line rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.message}</p>}

      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" type="submit" disabled={pending}>{pending ? tr("Menyimpan…") : mode === "edit" ? tr("Simpan perubahan") : tr("Simpan katalog")}</button>
        {mode === "add" && (
          <button className="btn-secondary" type="submit" disabled={pending} onClick={() => { againRef.current = true; }}>{tr("💾 Simpan & tambah lagi")}</button>
        )}
      </div>
    </form>
  );
}

function CoverPreview({ url }: { url: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="h-20 w-14 rounded border object-cover" style={{ borderColor: "var(--line)" }} />;
}
function CField({ label, name, value, onChange, req, placeholder }: { label: string; name: string; value: string; onChange: (v: string) => void; req?: boolean; placeholder?: string }) {
  const t = useT();
  return (
    <div><label className="label" htmlFor={name}>{t(label)}{req ? " *" : ""}</label>
      <input id={name} name={name} required={req} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder ? t(placeholder) : undefined} className="input" /></div>
  );
}
function Field({ label, name, def, req, placeholder }: { label: string; name: string; def?: string | null; req?: boolean; placeholder?: string }) {
  const t = useT();
  return (
    <div><label className="label" htmlFor={name}>{t(label)}{req ? " *" : ""}</label>
      <input id={name} name={name} required={req} defaultValue={def ?? ""} placeholder={placeholder ? t(placeholder) : undefined} className="input" /></div>
  );
}
function SelectFree({ label, name, def, options }: { label: string; name: string; def?: string | null; options: string[] }) {
  const t = useT();
  return (
    <div><label className="label" htmlFor={name}>{t(label)}</label>
      <input id={name} name={name} defaultValue={def ?? ""} list={`dl_${name}`} className="input" />
      <datalist id={`dl_${name}`}>{options.map((o) => <option key={o} value={o} />)}</datalist></div>
  );
}
function MasterSelect({ label, name, options }: { label: string; name: string; options: { id: string; name: string; isDefault?: boolean }[] }) {
  const t = useT();
  const def = options.find((o) => o.isDefault)?.id ?? "";
  return (
    <div><label className="label" htmlFor={name}>{t(label)}</label>
      <select id={name} name={name} className="input" defaultValue={def}><option value="">—</option>{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
  );
}
