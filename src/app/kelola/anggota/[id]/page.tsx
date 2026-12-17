import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMember, listMemberTypes, getConfig } from "@/lib/hub";
import { StateForm } from "@/components/StateForm";
import { saveMemberAction, deleteMemberAction, eraseMemberAction, mergeMemberAction } from "../../actions";
import { getT } from "@/lib/i18n";

function d(v: string | null) { return v ? new Date(v).toISOString().slice(0, 10) : ""; }

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
const tglp = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default async function MemberEditPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await can("anggota"))) return <NoAccess module="anggota" />;
  const { id } = await params;
  const tr = await getT();
  let detail;
  try { detail = await getMember(id); } catch { notFound(); }
  const m = detail.member;
  const [{ memberTypes }, cfg] = await Promise.all([listMemberTypes(), getConfig()]);
  const memberFields = cfg.policy?.memberFields ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/kelola/anggota" className="text-sm" style={{ color: "var(--muted)" }}>{tr("← Kembali ke anggota")}</Link>
        <div className="mt-1 flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold">{m.name} <span className="font-mono text-sm" style={{ color: "var(--muted)" }}>{m.memberCode}</span></h1>
          <Link href={`/kelola/anggota/${m.id}/kartu`} className="btn-secondary shrink-0">{tr("Cetak kartu 🪪")}</Link>
        </div>
      </div>

      <div className="card">
        <StateForm action={saveMemberAction} submit={tr("Simpan perubahan")}>
          <input type="hidden" name="id" value={m.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">{tr("Nama *")}</label><input name="name" required defaultValue={m.name} className="input" /></div>
            <div><label className="label">{tr("Nomor anggota")}</label><input name="memberCode" defaultValue={m.memberCode} className="input font-mono" /></div>
            <div><label className="label">{tr("Tipe anggota")}</label>
              <select name="memberTypeId" className="input" defaultValue={m.memberTypeId ?? ""}>
                <option value="">—</option>{memberTypes.map((mt) => <option key={mt.id} value={mt.id}>{mt.name}</option>)}
              </select>
            </div>
            <div><label className="label">{tr("Jenis kelamin")}</label>
              <select name="gender" className="input" defaultValue={m.gender ?? ""}><option value="">—</option><option value="1">{tr("Laki-laki")}</option><option value="2">{tr("Perempuan")}</option></select>
            </div>
            <div><label className="label">{tr("Email")}</label><input name="email" type="email" defaultValue={m.email ?? ""} className="input" /></div>
            <div><label className="label">{tr("Telepon/WA")}</label><input name="phone" defaultValue={m.phone ?? ""} className="input" /></div>
            <div><label className="label">{tr("Institusi/sekolah")}</label><input name="institution" defaultValue={m.institution ?? ""} className="input" /></div>
            <div><label className="label">{tr("Tanggal lahir")}</label><input name="birthDate" type="date" defaultValue={d(m.birthDate)} className="input" /></div>
            <div><label className="label">{tr("Kedaluwarsa pada")}</label><input name="expireDate" type="date" defaultValue={d(m.expireDate)} className="input" /></div>
            <div><label className="label">{tr("PIN area anggota (opsional)")}</label><input name="pin" placeholder={tr("ubah bila perlu")} className="input" /></div>
            <div className="sm:col-span-2"><label className="label">{tr("Alamat")}</label><input name="address" defaultValue={m.address ?? ""} className="input" /></div>
            <div className="sm:col-span-2"><label className="label">{tr("Catatan")}</label><input name="notes" defaultValue={m.notes ?? ""} className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPending" defaultChecked={m.isPending} /> {tr("Menunggu verifikasi")}</label>
            <div className="sm:col-span-2"><label className="label">{tr("Pesan staf (tampil saat transaksi anggota ini)")}</label><input name="staffAlert" defaultValue={m.staffAlert ?? ""} className="input" placeholder={tr("mis. minta KTP diperbarui")} /></div>
            <div><label className="label">{tr("Blokir pinjam sampai")}</label><input name="blockedUntil" type="date" defaultValue={d(m.blockedUntil)} className="input" /></div>
            <div><label className="label">{tr("Alasan blokir")}</label><input name="blockReason" defaultValue={m.blockReason ?? ""} className="input" /></div>
            {memberFields.map((f) => (
              <div key={f.key}><label className="label">{f.label}</label>
                {f.type === "select" ? (
                  <select name={`cf_${f.key}`} className="input" defaultValue={m.customData?.[f.key] ?? ""}><option value="">—</option>{(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}</select>
                ) : (
                  <input name={`cf_${f.key}`} type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} defaultValue={m.customData?.[f.key] ?? ""} className="input" />
                )}
              </div>
            ))}
          </div>
        </StateForm>
      </div>

      {/* Riwayat denda */}
      <section>
        <h2 className="mb-2 font-semibold">{tr("Denda")} {detail.fineBalance > 0 && <span style={{ color: "var(--danger)" }}>{tr(" · saldo {amt}", { amt: rupiah(detail.fineBalance) })}</span>}</h2>
        {detail.fines.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("Belum ada catatan denda.")}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
            <table className="w-full text-sm">
              <thead><tr className="text-left" style={{ background: "var(--line)" }}><th className="px-3 py-2">{tr("Tanggal")}</th><th className="px-3 py-2">{tr("Keterangan")}</th><th className="px-3 py-2 text-right">{tr("Denda")}</th><th className="px-3 py-2 text-right">{tr("Bayar")}</th></tr></thead>
              <tbody>
                {detail.fines.map((f, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: "var(--line)" }}>
                    <td className="px-3 py-1.5 text-xs">{tglp(f.date)}</td>
                    <td className="px-3 py-1.5">{f.description ?? "—"}</td>
                    <td className="px-3 py-1.5 text-right" style={{ color: f.debit ? "var(--danger)" : "var(--muted)" }}>{f.debit ? rupiah(f.debit) : "—"}</td>
                    <td className="px-3 py-1.5 text-right" style={{ color: f.credit ? "var(--success)" : "var(--muted)" }}>{f.credit ? rupiah(f.credit) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{tr("Kelola pembayaran denda dari")} <Link href="/kelola/sirkulasi" className="underline">{tr("Sirkulasi")}</Link> {tr("(cari anggota → Lunasi).")}</p>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{tr("Data pribadi (UU PDP) 🔐")}</h2>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("Anggota berhak meminta salinan datanya dan penghapusan data pribadinya. Riwayat pinjam tetap dipakai untuk statistik, tetapi tidak lagi terhubung ke identitas.")}</p>
        <a className="btn-secondary inline-block" href={`/api/anggota-export?id=${m.id}`}>{tr("Unduh data anggota (JSON) ⬇")}</a>
        <StateForm action={eraseMemberAction} submit={tr("Hapus & anonimkan data pribadi")}>
          <input type="hidden" name="id" value={m.id} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="force" /> {tr("Hapus walau masih ada denda terutang")}</label>
        </StateForm>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{tr("Gabung anggota ganda")}</h2>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("Pindahkan seluruh riwayat (pinjaman, reservasi, denda, ulasan, kunjungan) anggota ini ke anggota lain, lalu anggota ini disingkirkan. Tidak bisa dibatalkan.")}</p>
        <StateForm action={mergeMemberAction} submit={tr("Gabungkan")}>
          <input type="hidden" name="id" value={m.id} />
          <div><label className="label">{tr("Kode anggota tujuan")}</label><input name="intoCode" className="input max-w-xs font-mono" required /></div>
        </StateForm>
      </section>

      <form action={deleteMemberAction}>
        <input type="hidden" name="id" value={m.id} />
        <button className="text-sm text-red-600" type="submit">{tr("Hapus anggota")}</button>
      </form>
    </div>
  );
}
