import { isAdmin } from "@/lib/auth-site";
import { NoAccess } from "@/components/NoAccess";
import { StateForm } from "@/components/StateForm";
import { getEvents } from "@/lib/hub";
import { saveEventAction, delEventAction } from "../actions";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AgendaKelolaPage() {
  if (!(await isAdmin())) return <NoAccess module="koleksi" />;
  const t = await getT();
  const { events } = await getEvents(true);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t("Agenda & kegiatan")}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t("Tampil di beranda situsmu dan di halaman Agenda aliansi. Waktu dalam WIB.")}</p>
      </div>
      <section className="card">
        <StateForm action={saveEventAction} submit={t("Tambah")}>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="label sm:col-span-2">{t("Judul")}<input name="title" className="input" required /></label>
            <label className="label">{t("Mulai")}<input name="startsAt" type="datetime-local" className="input" required /></label>
            <label className="label">{t("Selesai")}<input name="endsAt" type="datetime-local" className="input" /></label>
            <label className="label">{t("Tempat")}<input name="location" className="input" /></label>
            <label className="label">{t("Tautan")}<input name="url" type="url" className="input" /></label>
            <label className="label sm:col-span-2">{t("Keterangan")}<textarea name="description" className="input" rows={3} /></label>
          </div>
        </StateForm>
      </section>
      <ul className="space-y-2">
        {events.map((e) => (
          <li key={e.id} className="card flex flex-wrap items-center justify-between gap-3 !p-3 text-sm">
            <span><b>{e.title}</b> · {new Date(e.startsAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}{e.location ? ` · ${e.location}` : ""}</span>
            <form action={delEventAction}><input type="hidden" name="id" value={e.id} /><button className="btn-danger !px-3 !py-1.5 text-xs" type="submit">{t("Hapus")}</button></form>
          </li>
        ))}
      </ul>
    </div>
  );
}
