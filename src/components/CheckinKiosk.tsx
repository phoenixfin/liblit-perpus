"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { checkinAction } from "@/app/kunjungan/actions";
import { useT } from "./I18n";

type Result = { name: string; stamped?: boolean; already?: boolean; badges: string[]; room?: string };

// Check-in untuk meja depan (tablet/PC) maupun ponsel pengunjung: ketik/pindai nomor kartu atau paspor,
// pilih ruang, selesai. Pemindai barcode bekerja sebagai papan ketik (diakhiri Enter).
export function CheckinKiosk({ initialToday, rooms, libName }: { initialToday: number; rooms: string[]; libName: string }) {
  const t = useT();
  const [busy, start] = useTransition();
  const [code, setCode] = useState("");
  const [guest, setGuest] = useState(false);
  const [name, setName] = useState("");
  const [room, setRoom] = useState(rooms[0] ?? "");
  const [today, setToday] = useState(initialToday);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [recent, setRecent] = useState<{ at: string; name: string; room?: string }[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { setNow(new Date()); const i = setInterval(() => setNow(new Date()), 20_000); return () => clearInterval(i); }, []);
  // hasil tampil sebentar lalu kembali ke layar siap-pindai untuk pengunjung berikutnya
  useEffect(() => { if (!res && !err) return; const i = setTimeout(() => { setRes(null); setErr(null); input.current?.focus(); }, 7000); return () => clearTimeout(i); }, [res, err]);

  const submit = () => {
    const v = code.trim();
    if (!guest && !v) return;
    if (guest && !name.trim()) return;
    start(async () => {
      setErr(null); setRes(null);
      const isPassport = /^lb-/i.test(v);
      const r = await checkinAction({ passportNumber: !guest && isPassport ? v.toUpperCase() : undefined, memberCode: !guest && !isPassport ? v : undefined, name: guest ? name.trim() : undefined, room: room || undefined });
      if (r.error) { setErr(r.error); return; }
      const nm = r.name ?? name.trim();
      setRes({ name: nm, stamped: r.passport?.stamped, already: r.passport?.alreadyVisited, badges: r.passport?.newBadges ?? [], room });
      if (typeof r.today === "number") setToday(r.today);
      // daftar "baru saja" hanya di layar ini (nama depan saja, tidak disimpan)
      setRecent((x) => [{ at: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }), name: nm.split(" ")[0], room }, ...x].slice(0, 6));
      setCode(""); setName("");
    });
  };

  const time = now?.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":") ?? "";
  const date = now?.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) ?? "";

  return (
    <div className="grid min-h-[34rem] lg:grid-cols-[1.25fr_1fr]">
      <div className="px-5 py-8 sm:px-10 sm:py-10" style={{ background: "var(--bg)" }}>
        <p className="mono text-xs uppercase tracking-[.2em]" style={{ color: "var(--primary)" }}>{t("Selamat datang di")} {libName}</p>
        <h1 className="display mt-2 text-3xl font-bold leading-tight sm:text-4xl">{t("Catat kunjunganmu hari ini")}</h1>
        <p className="mono mt-4 text-5xl font-bold sm:text-6xl" style={{ color: "var(--primary)" }} suppressHydrationWarning>{time}</p>
        <p className="mono text-sm" style={{ color: "var(--muted)" }} suppressHydrationWarning>{date}</p>

        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-6 border-2 border-dashed p-5 text-center" style={{ borderColor: "var(--primary)", background: "var(--surface)" }}>
          <p className="mono text-xs uppercase tracking-[.14em]">① {guest ? t("Nama tamu") : t("Pindai / ketik nomor kartu anggota atau paspor")}</p>
          {guest ? (
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus className="mono mx-auto mt-3 block w-full max-w-md border-b-[3px] bg-transparent p-2 text-center text-xl outline-none" style={{ borderColor: "var(--ink)" }} placeholder={t("Nama lengkap")} />
          ) : (
            <input ref={input} value={code} onChange={(e) => setCode(e.target.value)} autoFocus autoComplete="off" inputMode="text" className="mono mx-auto mt-3 block w-full max-w-md border-b-[3px] bg-transparent p-2 text-center text-xl outline-none" style={{ borderColor: "var(--ink)" }} placeholder="LB-000123 / 10023" aria-label={t("Nomor kartu")} />
          )}
          {rooms.length > 0 && (
            <div className="mt-5">
              <p className="mono mb-1.5 text-xs uppercase tracking-[.14em]">② {t("Ruang yang dituju")}</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {rooms.map((r) => (
                  <button key={r} type="button" onClick={() => setRoom(r)} aria-pressed={room === r} className="mono border-[1.5px] px-3.5 py-1.5 text-xs" style={room === r ? { background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" } : { borderColor: "var(--ink)" }}>{r}</button>
                ))}
              </div>
            </div>
          )}
          <button type="submit" disabled={busy} className="btn-primary mt-5 !px-10 !py-3 text-base">{busy ? "…" : t("Check-in ✓")}</button>
          <p className="mono mt-3 text-xs" style={{ color: "var(--muted)" }}>
            <button type="button" className="underline" onClick={() => { setGuest(!guest); setErr(null); }}>{guest ? t("← Pakai kartu / paspor") : t("Belum punya kartu? Masuk sebagai tamu")}</button>
          </p>
        </form>

        <div aria-live="polite">
          {res && (
            <div className="mt-5 flex items-center gap-4 border p-4 shadow-sm" style={{ background: "var(--surface)", borderColor: "var(--line)" }}>
              <div className="mono flex h-20 w-20 shrink-0 -rotate-12 flex-col items-center justify-center rounded-full border-[3px] border-double text-center text-[10px] font-bold leading-tight" style={{ color: "var(--primary)", borderColor: "var(--primary)" }}>
                {t("HADIR")}<span className="text-xl">{new Date().getDate()}</span>{new Date().toLocaleDateString("id-ID", { month: "short" }).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="display text-xl font-bold">{t("Selamat datang, {name}!", { name: res.name })}</p>
                {res.room && <p className="text-sm" style={{ color: "var(--muted)" }}>{t("Ruang")}: {res.room}</p>}
                {res.stamped && <p className="mono text-xs" style={{ color: "var(--success)" }}>📗 {t("Paspor dicap untuk perpus ini")}</p>}
                {res.already && <p className="mono text-xs" style={{ color: "var(--muted)" }}>{t("Perpus ini sudah ada di paspormu.")}</p>}
                {res.badges.length > 0 && <p className="mono text-xs font-bold" style={{ color: "var(--accent)" }}>🏅 {t("Badge baru")}: {res.badges.join(", ")}</p>}
              </div>
            </div>
          )}
          {err && <p role="alert" className="mt-5 border p-4 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 10%, transparent)", color: "var(--danger)", borderColor: "var(--danger)" }}>{err}</p>}
        </div>
      </div>

      <aside className="px-5 py-8 sm:px-8 sm:py-10" style={{ background: "var(--primary-dark)", color: "#f1e7d0" }}>
        <p className="mono text-[11px] uppercase tracking-[.2em]" style={{ color: "var(--accent)" }}>{t("Pengunjung hari ini")}</p>
        <p className="mono mt-1 text-7xl font-bold leading-none" style={{ color: "var(--accent)" }}>{today}</p>
        <p className="mt-1 text-sm opacity-80">{t("orang tercatat hari ini")}</p>
        <p className="mono mt-8 text-[11px] uppercase tracking-[.2em]" style={{ color: "var(--accent)" }}>{t("Baru saja check-in")}</p>
        <ul className="mono mt-2 text-sm">
          {recent.length === 0 && <li className="py-2 opacity-60">{t("Belum ada di layar ini.")}</li>}
          {recent.map((r, i) => (
            <li key={i} className="flex justify-between border-b border-white/15 py-1.5"><span><span style={{ color: "#e8c46a" }}>{r.at}</span> &nbsp;{r.name}</span><span className="opacity-70">{r.room}</span></li>
          ))}
        </ul>
        <p className="mt-8 border border-white/20 p-3 text-xs opacity-80">{t("Tip: buka halaman ini di tablet meja depan (layar penuh) dan sambungkan pemindai barcode — hasil pindai masuk otomatis.")}</p>
      </aside>
    </div>
  );
}
