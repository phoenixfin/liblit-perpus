import Link from "next/link";
import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { bulkMembers, listMemberTypes } from "@/lib/hub";
import { StateForm } from "@/components/StateForm";
import { bulkMemberAction } from "../../actions";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

// Perpanjang atau bersihkan anggota kedaluwarsa secara massal. Pratinjau (jumlah sasaran) selalu tampil dulu.
export default async function BersihPage({ searchParams }: { searchParams: Promise<{ tipe?: string; bulan?: string; hari?: string }> }) {
  if (!(await can("anggota"))) return <NoAccess module="anggota" />;
  const t = await getT();
  const sp = await searchParams;
  const tipe = sp.tipe || undefined;
  const bulan = Math.min(60, Math.max(1, parseInt(sp.bulan ?? "12", 10) || 12));
  const hari = Math.max(30, parseInt(sp.hari ?? "365", 10) || 365);
  const [{ memberTypes }, ext, cln] = await Promise.all([
    listMemberTypes(),
    bulkMembers({ op: "bulk-extend", months: bulan, memberTypeId: tipe, dryRun: true }),
    bulkMembers({ op: "bulk-clean", days: hari, memberTypeId: tipe, dryRun: true }),
  ]);
  return (
    <div className="space-y-5">
      <div>
        <Link href="/kelola/anggota" className="text-sm" style={{ color: "var(--muted)" }}>{t("← Kembali")}</Link>
        <h1 className="mt-1 text-xl font-bold">{t("Anggota kedaluwarsa 🧹")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Perpanjang keanggotaan yang sudah lewat, atau singkirkan yang lama tak aktif. Jumlah sasaran ditampilkan sebelum Anda menjalankan.")}</p>
      </div>

      <form className="card flex flex-wrap items-end gap-3" method="get">
        <div><label className="label">{t("Tipe anggota")}</label>
          <select name="tipe" defaultValue={tipe ?? ""} className="input"><option value="">{t("Semua tipe")}</option>{memberTypes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
        <div><label className="label">{t("Perpanjang (bulan)")}</label><input name="bulan" type="number" min={1} max={60} defaultValue={bulan} className="input w-28" /></div>
        <div><label className="label">{t("Singkirkan bila kedaluwarsa > (hari)")}</label><input name="hari" type="number" min={30} defaultValue={hari} className="input w-32" /></div>
        <button className="btn-secondary" type="submit">{t("Hitung ulang")}</button>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="font-semibold">{t("Perpanjang anggota kedaluwarsa")}</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Sasaran: {n} anggota yang masa berlakunya sudah lewat. Berlaku {m} bulan dari hari ini.", { n: ext.count ?? 0, m: bulan })}</p>
          <div className="mt-3">
            <StateForm action={bulkMemberAction} submit={t("Perpanjang {n} anggota", { n: ext.count ?? 0 })}>
              <input type="hidden" name="op" value="bulk-extend" /><input type="hidden" name="months" value={bulan} /><input type="hidden" name="memberTypeId" value={tipe ?? ""} />
            </StateForm>
          </div>
        </div>
        <div className="card">
          <h2 className="font-semibold">{t("Singkirkan anggota lama tak aktif")}</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Sasaran: {n} anggota kedaluwarsa lebih dari {d} hari. {s} dilewati karena masih punya pinjaman atau denda. Anggota yang disingkirkan hilang dari daftar (data dasar tersimpan; riwayat pinjam tetap untuk statistik).", { n: cln.count ?? 0, d: hari, s: cln.skipped ?? 0 })}</p>
          <div className="mt-3">
            <StateForm action={bulkMemberAction} submit={t("Singkirkan {n} anggota", { n: cln.count ?? 0 })}>
              <input type="hidden" name="op" value="bulk-clean" /><input type="hidden" name="days" value={hari} /><input type="hidden" name="memberTypeId" value={tipe ?? ""} />
            </StateForm>
          </div>
        </div>
      </div>
    </div>
  );
}
