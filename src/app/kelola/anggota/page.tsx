import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { listMembers, listMemberTypes } from "@/lib/hub";
import { StateForm } from "@/components/StateForm";
import { saveMemberAction } from "../actions";
import { getT } from "@/lib/i18n";

export default async function AnggotaPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  if (!(await can("anggota"))) return <NoAccess module="anggota" />;
  const sp = await searchParams;
  const tr = await getT();
  const q = typeof sp.q === "string" ? sp.q : "";
  const perPage = 50;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const [{ total, members }, { memberTypes }] = await Promise.all([listMembers(q, perPage, (page - 1) * perPage), listMemberTypes()]);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const qs = (p: number) => `?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) }).toString()}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{tr("Anggota 👥")}</h1>
        <div className="flex gap-2 text-sm">
          <Link href="/kelola/anggota/bersih" className="btn-secondary">{tr("Kedaluwarsa massal")}</Link>
          <Link href="/kelola/anggota/kartu" className="btn-secondary">{tr("Cetak kartu massal")}</Link>
          <Link href="/kelola/anggota/tipe" className="btn-secondary">{tr("Kelola tipe anggota")}</Link>
        </div>
      </div>

      {/* Tambah anggota */}
      <div className="card">
        <p className="mb-2 text-sm font-semibold">{tr("Daftar anggota baru")}</p>
        <StateForm action={saveMemberAction} submit={tr("Simpan anggota")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">{tr("Nama *")}</label><input name="name" required className="input" /></div>
            <div><label className="label">{tr("Nomor anggota")}</label><input name="memberCode" placeholder={tr("otomatis bila kosong")} className="input font-mono" /></div>
            <div><label className="label">{tr("Tipe anggota")}</label>
              <select name="memberTypeId" className="input" defaultValue={memberTypes.find((t) => t.isDefault)?.id ?? ""}>
                <option value="">—</option>
                {memberTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div><label className="label">{tr("Jenis kelamin")}</label>
              <select name="gender" className="input" defaultValue=""><option value="">—</option><option value="1">{tr("Laki-laki")}</option><option value="2">{tr("Perempuan")}</option></select>
            </div>
            <div><label className="label">{tr("Email")}</label><input name="email" type="email" className="input" /></div>
            <div><label className="label">{tr("Telepon/WA")}</label><input name="phone" className="input" /></div>
            <div><label className="label">{tr("Institusi/sekolah")}</label><input name="institution" className="input" /></div>
            <div><label className="label">{tr("Tanggal kedaluwarsa")}</label><input name="expireDate" type="date" className="input" /></div>
            <div className="sm:col-span-2"><label className="label">{tr("Alamat")}</label><input name="address" className="input" /></div>
          </div>
        </StateForm>
      </div>

      {/* Daftar anggota */}
      <div>
        <form className="mb-3 flex gap-2">
          <input name="q" defaultValue={q} placeholder={tr("Cari nama / nomor / email…")} className="input" />
          <button className="btn-secondary shrink-0" type="submit">{tr("Cari")}</button>
        </form>
        <p className="mb-2 text-sm" style={{ color: "var(--muted)" }}>{tr("{n} anggota", { n: total })}</p>
        <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--line)" }}>
          <table className="w-full text-sm">
            <thead><tr className="text-left" style={{ background: "var(--line)" }}>
              <th className="px-3 py-2">{tr("Nomor")}</th><th className="px-3 py-2">{tr("Nama")}</th><th className="px-3 py-2">{tr("Tipe")}</th>
              <th className="px-3 py-2">{tr("Pinjam")}</th><th className="px-3 py-2">{tr("Status")}</th><th className="px-3 py-2"></th>
            </tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                  <td className="px-3 py-2 font-mono text-xs">{m.memberCode}</td>
                  <td className="px-3 py-2">{m.name}{m.institution ? <span className="block text-xs" style={{ color: "var(--muted)" }}>{m.institution}</span> : null}</td>
                  <td className="px-3 py-2 text-xs">{m.memberType ?? "—"}</td>
                  <td className="px-3 py-2 text-xs">{m.activeLoans}</td>
                  <td className="px-3 py-2 text-xs">
                    {m.isPending ? <span style={{ color: "var(--muted)" }}>{tr("Menunggu")}</span> : m.expired ? <span style={{ color: "var(--danger)" }}>{tr("Kedaluwarsa")}</span> : <span style={{ color: "var(--success)" }}>{tr("Aktif")}</span>}
                  </td>
                  <td className="px-3 py-2 text-right"><Link href={`/kelola/anggota/${m.id}`} className="text-sm font-medium" style={{ color: "var(--accent)" }}>{tr("Sunting →")}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {members.length === 0 && <p className="mt-4 text-center text-sm" style={{ color: "var(--muted)" }}>{tr("Belum ada anggota.")}</p>}
        {totalPages > 1 && (
          <nav className="mt-4 flex items-center justify-center gap-3 text-sm">
            {page > 1 ? <Link href={qs(page - 1)} className="btn-secondary">←</Link> : <span className="btn-secondary opacity-40">←</span>}
            <span style={{ color: "var(--muted)" }}>{tr("Hal {p}/{n}", { p: page, n: totalPages })}</span>
            {page < totalPages ? <Link href={qs(page + 1)} className="btn-secondary">→</Link> : <span className="btn-secondary opacity-40">→</span>}
          </nav>
        )}
      </div>
    </div>
  );
}
