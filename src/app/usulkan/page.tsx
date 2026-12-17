import Link from "next/link";
import { getConfig } from "@/lib/hub";
import { getMemberSession } from "@/lib/member-session";
import { StateForm } from "@/components/StateForm";
import { requestBookAction } from "./actions";
import { PageHero } from "@/components/PageHero";
import { getT } from "@/lib/i18n";

export default async function UsulkanPage({ searchParams }: { searchParams: Promise<{ title?: string }> }) {
  const [cfg, memberId, sp, t] = await Promise.all([getConfig(), getMemberSession(), searchParams, getT()]);
  const name = cfg.theme.name || cfg.library.name;
  const prefill = typeof sp.title === "string" ? sp.title : "";

  return (
    <div>
      <PageHero eyebrow={t("nav.suggest")} title={t("Usulkan Buku")} desc={t("Ada buku yang kamu ingin {name} adakan? Usulkan di sini — pustakawan akan meninjau.", { name })} />
      <div className="relative z-10 mx-auto -mt-8 max-w-xl px-4 pb-4">
      <div className="rounded-3xl border p-6 sm:p-8" style={{ background: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-md)" }}>
        <StateForm action={requestBookAction} submit="Kirim usulan">
          <input type="hidden" name="_t" value={Date.now()} />
          <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <div><label className="label" htmlFor="title">Judul buku *</label><input id="title" name="title" required defaultValue={prefill} className="input" /></div>
          <div><label className="label" htmlFor="author">Pengarang</label><input id="author" name="author" className="input" /></div>
          <div><label className="label" htmlFor="isbn">ISBN (opsional)</label><input id="isbn" name="isbn" className="input font-mono" /></div>
          <div><label className="label" htmlFor="note">Alasan / catatan</label><textarea id="note" name="note" rows={2} className="input" placeholder="Kenapa ingin buku ini?" /></div>
          {!memberId && (
            <div className="grid gap-3 sm:grid-cols-2 border-t pt-3" style={{ borderColor: "var(--line)" }}>
              <div><label className="label" htmlFor="requesterName">Namamu *</label><input id="requesterName" name="requesterName" required={!memberId} className="input" /></div>
              <div><label className="label" htmlFor="contact">WA / email (opsional)</label><input id="contact" name="contact" className="input" /></div>
            </div>
          )}
          {memberId && <p className="text-xs" style={{ color: "var(--muted)" }}>Terkirim sebagai anggota yang sedang login.</p>}
        </StateForm>
      </div>
      <p className="mt-6 text-center text-sm"><Link href="/katalog" className="underline" style={{ color: "var(--accent)" }}>← {t("nav.catalog")}</Link></p>
      </div>
    </div>
  );
}
