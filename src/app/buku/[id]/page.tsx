import Link from "next/link";
import { can } from "@/lib/auth-site";
import { assignClassAction } from "@/app/kelola/actions";
import { notFound } from "next/navigation";
import { getBiblioDetail, getLocalClasses, listCatalog } from "@/lib/hub";
import { getMemberSession } from "@/lib/member-session";
import { ReserveButton } from "@/components/ReserveButton";
import { SaveToList } from "@/components/SaveToList";
import { ReviewForm, Stars } from "@/components/ReviewForm";
import { MEDIA_PRESETS } from "@/lib/types";
import { BookCover } from "@/components/BookCover";

const ROLE: Record<number, string> = { 1: "", 2: "", 3: "(ed.)", 4: "(terj.)", 5: "(ilus.)", 6: "(peny.)" };

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="flex gap-3 py-1.5 text-sm" style={{ borderColor: "var(--line)" }}>
      <dt className="w-40 shrink-0" style={{ color: "var(--muted)" }}>{label}</dt>
      <dd className="min-w-0">{value}</dd>
    </div>
  );
}

export default async function BukuDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let detail;
  try { detail = await getBiblioDetail(id); } catch { notFound(); }
  const b = detail.biblio;
  // Judul terkait: pencarian sederhana berdasarkan subjek pertama (atau pengarang pertama), tanpa judul ini sendiri.
  const seed = (b.subjects ?? "").split(/[;,\n]/)[0]?.trim() || b.authors.split(/[;,]/)[0]?.trim() || "";
  const related = seed ? (await listCatalog(seed, 12, 0).catch(() => ({ items: [] }))).items.map((x) => x.biblio).filter((x, i, a) => x.id !== b.id && a.findIndex((y) => y.id === x.id) === i).slice(0, 6) : [];
  const loggedIn = (await getMemberSession()) != null;
  const classes = (await can("koleksi")) ? (await getLocalClasses().catch(() => ({ classes: [] }))).classes : [];
  const mediaFields = (() => {
    if (!b.mediaData) return [];
    let obj: Record<string, string> = {};
    try { obj = JSON.parse(b.mediaData); } catch { return []; }
    const preset = MEDIA_PRESETS[b.gmd] ?? [];
    return preset.map((p) => ({ label: p.label, value: obj[p.key] })).filter((r) => r.value);
  })();

  const authorsLine = b.authorList.length
    ? b.authorList.map((a) => `${a.name}${ROLE[a.role] ? " " + ROLE[a.role] : ""}`).join("; ")
    : b.authors;
  const citation = `${b.authors || "—"}. ${b.title}.${b.pubPlace ? " " + b.pubPlace + ":" : ""}${b.publisher ? " " + b.publisher + "," : ""}${b.publishYear ? " " + b.publishYear : ""}.`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/katalog" className="text-sm font-medium" style={{ color: "var(--primary)" }}>← Kembali ke katalog</Link>

      <div className="mt-4 flex flex-col gap-6 sm:flex-row">
        <div className="mx-auto shrink-0 sm:mx-0">
          <BookCover title={b.title} authors={b.authors} coverUrl={b.coverUrl} size="lg" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="chip" style={{ background: "var(--line)", color: "var(--muted)" }}>{b.gmd}</span>
          {b.isLocalIndie && <span className="chip ml-1" style={{ background: "color-mix(in srgb, var(--accent) 15%, transparent)", color: "var(--accent)" }}>Indie/lokal</span>}
          <h1 className="display mt-2 text-3xl font-bold leading-tight">{b.title}{b.subtitle ? <span className="font-normal" style={{ color: "var(--muted)" }}> : {b.subtitle}</span> : null}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{authorsLine || "—"}</p>

          {classes.length > 0 && (
            <form action={assignClassAction} className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <input type="hidden" name="biblioId" value={b.id} />
              <label className="font-semibold" htmlFor="classId">Kelas lokal</label>
              <select id="classId" name="classId" defaultValue={detail.localClass?.id ?? ""} className="input !w-auto" key={detail.localClass?.id ?? ""}>
                <option value="">—</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
              </select>
              <button className="btn-secondary !py-1.5" type="submit">Simpan</button>
            </form>
          )}

          <div className="mt-3">
            <span className="chip" style={detail.availability.available > 0
              ? { background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" }
              : { background: "var(--line)", color: "var(--muted)" }}>
              {detail.availability.available > 0 ? `${detail.availability.available}/${detail.availability.total} eksemplar tersedia` : "Semua sedang dipinjam"}
            </span>
          </div>

          <div className="mt-3">
            <ReserveButton biblioId={b.id} loggedIn={loggedIn} />
            {loggedIn && <div className="mt-2"><SaveToList biblioId={b.id} /></div>}
          </div>

          {detail.reviews.avg != null && (
            <p className="mt-3 text-sm"><Stars value={detail.reviews.avg} /> <span style={{ color: "var(--muted)" }}>{detail.reviews.avg.toFixed(1)} · {detail.reviews.count} ulasan</span></p>
          )}

          {b.tags && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {b.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                <Link key={t} href={`/katalog?tag=${encodeURIComponent(t)}`} className="chip hover:opacity-80" style={{ background: "color-mix(in srgb, var(--accent) 12%, transparent)", color: "var(--accent)" }}>#{t}</Link>
              ))}
            </div>
          )}

          {b.description && (
            <div className="mt-4">
              <h2 className="text-sm font-semibold">Deskripsi</h2>
              <p className="mt-1 text-sm leading-relaxed">{b.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Ketersediaan per eksemplar */}
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Ketersediaan</h2>
        <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
          <table className="w-full text-sm">
            <thead><tr className="text-left" style={{ background: "var(--line)" }}>
              <th className="px-3 py-2">Barcode</th><th className="px-3 py-2">No. panggil</th><th className="px-3 py-2">Lokasi</th><th className="px-3 py-2">Status</th>
            </tr></thead>
            <tbody>
              {detail.items.map((it) => (
                <tr key={it.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                  <td className="px-3 py-2 font-mono text-xs">{it.barcode}</td>
                  <td className="px-3 py-2 text-xs">{it.callNumber || "—"}</td>
                  <td className="px-3 py-2 text-xs">{it.location || it.shelfLocation || "—"}</td>
                  <td className="px-3 py-2">
                    <span className="chip" style={it.status === "TERSEDIA"
                      ? { background: "color-mix(in srgb, var(--success) 14%, transparent)", color: "var(--success)" }
                      : { background: "var(--line)", color: "var(--muted)" }}>
                      {it.status === "TERSEDIA" ? "Tersedia" : it.status === "DIPINJAM" ? "Dipinjam" : it.status === "DIPESAN" ? "Dipesan" : it.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detail informasi */}
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Informasi detail</h2>
        <dl className="divide-y" style={{ borderColor: "var(--line)" }}>
          <Row label="Judul seri" value={b.seriesTitle} />
          <Row label="Pernyataan tanggung jawab" value={b.sor} />
          <Row label="Edisi" value={b.edition} />
          <Row label="Penerbitan" value={[b.pubPlace, b.publisher, b.publishYear].filter(Boolean).join(", ") || null} />
          <Row label="Deskripsi fisik" value={b.collation} />
          <Row label="ISBN/ISSN" value={b.isbn} />
          <Row label="Bahasa" value={b.language} />
          <Row label="Klasifikasi perpustakaan" value={detail.localClass ? `${detail.localClass.code} · ${detail.localClass.name}` : null} />
          <Row label="Klasifikasi pusat (DDC)" value={b.ddc} />
          <Row label="Klasifikasi" value={b.classification} />
          <Row label="No. panggil" value={b.callNumber} />
          <Row label="Tipe konten" value={b.contentType} />
          <Row label="Tipe media" value={b.mediaType} />
          <Row label="Tipe wadah" value={b.carrierType} />
          <Row label="Subjek" value={b.topicList.length ? b.topicList.map((t) => t.name).join("; ") : b.subjects} />
          <Row label="Info spesifik" value={b.specDetail} />
          {mediaFields.map((m, i) => <Row key={i} label={m.label} value={m.value} />)}
        </dl>
      </section>

      {/* Lampiran */}
      {b.attachments.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 font-semibold">Lampiran</h2>
          <ul className="space-y-1 text-sm">
            {b.attachments.map((a, i) => (
              <li key={i}>{a.url ? <a href={a.url} target="_blank" rel="noreferrer" className="underline" style={{ color: "var(--accent)" }}>{a.title}</a> : a.title}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Ulasan & rating */}
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Ulasan {detail.reviews.count > 0 && <span style={{ color: "var(--muted)" }}>({detail.reviews.count})</span>}</h2>
        <div className="space-y-3">
          {detail.reviews.list.map((r, i) => (
            <div key={i} className="rounded-lg border p-3" style={{ borderColor: "var(--line)" }}>
              <p className="text-sm font-semibold">{r.name} {r.rating != null && <Stars value={r.rating} />}</p>
              {r.body && <p className="mt-1 text-sm">{r.body}</p>}
            </div>
          ))}
          {detail.reviews.list.length === 0 && <p className="text-sm" style={{ color: "var(--muted)" }}>Belum ada ulasan. Jadilah yang pertama!</p>}
        </div>
        <div className="mt-4"><ReviewForm biblioId={b.id} loggedIn={loggedIn} /></div>
      </section>

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 font-semibold">Judul terkait</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {related.map((x) => (
              <li key={x.id}><Link href={`/buku/${x.id}`} className="block rounded-lg border p-3 text-sm hover:bg-black/5" style={{ borderColor: "var(--line)" }}><span className="font-medium">{x.title}</span><span className="block text-xs" style={{ color: "var(--muted)" }}>{x.authors}</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      {/* Sitasi */}
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Sitasi</h2>
        <p className="rounded-lg border p-3 text-sm" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>{citation}</p>
      </section>
    </div>
  );
}
