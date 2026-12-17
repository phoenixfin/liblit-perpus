import { can } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import Link from "next/link";
import { listMemberTypes } from "@/lib/hub";
import type { MemberType } from "@/lib/hub";
import { saveMemberTypeAction, deleteMemberTypeAction } from "../../actions";
import { getT, type TFn } from "@/lib/i18n";

function Num({ label, name, def, tr }: { label: string; name: string; def: number; tr: TFn }) {
  return <label className="text-xs">{tr(label)}<input name={name} type="number" min={0} defaultValue={def} className="input mt-0.5 !py-1" /></label>;
}

function TypeForm({ t, tr }: { t?: MemberType; tr: TFn }) {
  return (
    <form action={saveMemberTypeAction} className="card space-y-2">
      {t && <input type="hidden" name="id" value={t.id} />}
      <input name="name" defaultValue={t?.name ?? ""} placeholder={tr("Nama tipe (mis. Pelajar)")} required className="input font-semibold" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Num tr={tr} label="Maks pinjam" name="loanLimit" def={t?.loanLimit ?? 2} />
        <Num tr={tr} label="Lama (hari)" name="loanDays" def={t?.loanDays ?? 7} />
        <Num tr={tr} label="Maks perpanjang" name="reborrowLimit" def={t?.reborrowLimit ?? 1} />
        <Num tr={tr} label="Masa anggota (hari)" name="memberDays" def={t?.memberDays ?? 365} />
        <Num tr={tr} label="Denda/hari (Rp)" name="finePerDay" def={t?.finePerDay ?? 0} />
        <Num tr={tr} label="Toleransi (hari)" name="graceDays" def={t?.graceDays ?? 0} />
        <Num tr={tr} label="Maks reservasi" name="reserveLimit" def={t?.reserveLimit ?? 0} />
        <label className="flex items-end gap-1 text-xs"><input type="checkbox" name="reserveEnabled" defaultChecked={t?.reserveEnabled} /> {tr("boleh reservasi")}</label>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-secondary" type="submit">{t ? tr("Simpan") : tr("+ Tambah tipe")}</button>
        {t && !t.isDefault && (
          <button formAction={deleteMemberTypeAction} className="text-xs text-red-600" type="submit">{tr("Hapus")}</button>
        )}
      </div>
    </form>
  );
}

export default async function TipeAnggotaPage() {
  if (!(await can("anggota"))) return <NoAccess module="anggota" />;
  const { memberTypes } = await listMemberTypes();
  const tr = await getT();
  return (
    <div className="space-y-5">
      <div>
        <Link href="/kelola/anggota" className="text-sm" style={{ color: "var(--muted)" }}>{tr("← Kembali ke anggota")}</Link>
        <h1 className="mt-1 text-xl font-bold">{tr("Tipe anggota 🏷️")}</h1>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("Kebijakan default per tipe. Bisa dioverride per tipe koleksi di")} <Link href="/kelola/aturan" className="underline">{tr("Aturan pinjam")}</Link>.</p>
      </div>
      {memberTypes.map((mt) => <TypeForm key={mt.id} t={mt} tr={tr} />)}
      <TypeForm tr={tr} />
    </div>
  );
}
