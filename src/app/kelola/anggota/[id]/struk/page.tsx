import Link from "next/link";
import { notFound } from "next/navigation";
import { getMemberSession, getConfig } from "@/lib/hub";
import { PrintButton } from "@/components/PrintButton";
import { getT } from "@/lib/i18n";

const tgl = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default async function StrukPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getT();
  let session;
  try { session = await getMemberSession(id); } catch { notFound(); }
  const cfg = await getConfig();
  const libName = cfg.theme.name || cfg.library.name;
  const now = new Date().toLocaleString("id-ID");

  return (
    <div className="mx-auto max-w-sm px-4 py-6">
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } }`}</style>
      <div className="mb-4 flex items-center justify-between no-print">
        <Link href={`/kelola/anggota/${id}`} className="text-sm" style={{ color: "var(--muted)" }}>{t("← Kembali")}</Link>
        <PrintButton label={t("Cetak struk 🧾")} />
      </div>

      <div className="print-area font-mono text-xs">
        <p className="text-center text-sm font-bold">{libName}</p>
        <p className="text-center">{t("Bukti Peminjaman")}</p>
        <hr className="my-2" />
        <p>{t("Anggota :")} {session.member.name}</p>
        <p>{t("No.     :")} {session.member.memberCode}</p>
        <p>{t("Tanggal :")} {now}</p>
        <hr className="my-2" />
        {session.loans.length === 0 ? <p>{t("Tidak ada pinjaman aktif.")}</p> : session.loans.map((l, i) => (
          <div key={i} className="mb-1">
            <p>{i + 1}. {l.title}</p>
            <p className="pl-3">{t("{code} · jatuh tempo {due}", { code: l.barcode, due: tgl(l.dueDate) })}</p>
          </div>
        ))}
        <hr className="my-2" />
        <p>{t("Total pinjaman aktif: {n}", { n: session.loans.length })}</p>
        {session.fineBalance > 0 && <p>{t("Denda tertunggak: {amt}", { amt: "Rp" + session.fineBalance.toLocaleString("id-ID") })}</p>}
        <p className="mt-3 text-center">{t("Terima kasih 🙏")}</p>
      </div>
    </div>
  );
}
