import Link from "next/link";
import { asset } from "@/lib/asset";
import type { Block } from "@/lib/blocks";
import { Icon } from "./Icon";

const TONE: Record<string, string> = {
  primary: "linear-gradient(135deg, var(--primary-dark), var(--primary))",
  accent: "linear-gradient(135deg, color-mix(in srgb, var(--accent) 85%, #000), var(--accent))",
  dark: "linear-gradient(135deg, #14110d, #3a2e22)",
};

const isExternal = (h: string) => /^https?:\/\//i.test(h);
function Cta({ href, label, solid }: { href: string; label: string; solid?: boolean }) {
  const cls = "shape-btn inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold transition-transform hover:scale-[1.03]";
  const st = solid ? { background: "#fff", color: "var(--primary-dark)" } : { background: "var(--primary)", color: "#fff" };
  return isExternal(href)
    ? <a href={href} target="_blank" rel="noreferrer noopener" className={cls} style={st}>{label} <Icon name="arrow" size={14} /></a>
    : <Link href={href} className={cls} style={st}>{label} <Icon name="arrow" size={14} /></Link>;
}

function Title({ children, center }: { children?: string; center?: boolean }) {
  return children ? <h2 className={`section-title mb-5 ${center ? "text-center" : ""}`}>{children}</h2> : null;
}

/** Satu blok konten. `wrap` = kelas lebar pembungkus (beranda: max-w-6xl; halaman: lebih sempit). */
export function BlockView({ b, wrap = "max-w-6xl" }: { b: Block; wrap?: string }) {
  const outer = `sec mx-auto ${wrap} px-4`;
  switch (b.type) {
    case "text":
      return (
        <section className={`${outer} ${b.align === "center" ? "text-center" : ""}`}>
          <Title center={b.align === "center"}>{b.title}</Title>
          {b.body && <p className="max-w-3xl whitespace-pre-line text-lg leading-relaxed" style={{ color: "var(--muted)", marginInline: b.align === "center" ? "auto" : undefined }}>{b.body}</p>}
        </section>
      );
    case "imageText": {
      const img = asset(b.image);
      const left = b.side === "left";
      return (
        <section className={outer}>
          <div className={`grid items-center gap-8 ${img ? "md:grid-cols-2" : ""}`}>
            {img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt={b.title ?? ""} loading="lazy" className={`w-full object-cover ${left ? "" : "md:order-2"}`} style={{ borderRadius: "var(--radius-3xl)", boxShadow: "var(--shadow-md)", aspectRatio: "4 / 3" }} />
            )}
            <div className={left ? "" : "md:order-1"}>
              {b.title && <h2 className="section-title">{b.title}</h2>}
              {b.body && <p className="mt-3 whitespace-pre-line text-base leading-relaxed sm:text-lg" style={{ color: "var(--muted)" }}>{b.body}</p>}
              {b.ctaHref && b.ctaLabel && <div className="mt-5"><Cta href={b.ctaHref} label={b.ctaLabel} /></div>}
            </div>
          </div>
        </section>
      );
    }
    case "links":
      return (
        <section className={outer}>
          <Title>{b.title}</Title>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(b.items ?? []).map((it, i) => {
              const inner = (
                <>
                  <p className="display flex items-center justify-between text-lg font-bold">{it.a}<Icon name="arrow" size={16} /></p>
                  {it.c && <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{it.c}</p>}
                </>
              );
              return isExternal(it.b ?? "")
                ? <a key={i} href={it.b} target="_blank" rel="noreferrer noopener" className="tile lift block">{inner}</a>
                : <Link key={i} href={it.b ?? "/"} className="tile lift block">{inner}</Link>;
            })}
          </div>
        </section>
      );
    case "gallery":
      return (
        <section className={outer}>
          <Title>{b.title}</Title>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {(b.items ?? []).map((it, i) => (
              <figure key={i} className="overflow-hidden" style={{ borderRadius: "var(--radius-2xl)", border: "1px solid var(--line)", background: "var(--surface)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(it.a)} alt={it.b ?? ""} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                {it.b && <figcaption className="px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>{it.b}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      );
    case "faq":
      return (
        <section className={`${outer} max-w-3xl`}>
          <Title>{b.title}</Title>
          <div className="space-y-2">
            {(b.items ?? []).map((it, i) => (
              <details key={i} className="group tile !p-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold">
                  {it.a}<span className="shrink-0 transition-transform group-open:rotate-90" aria-hidden><Icon name="arrow" size={16} /></span>
                </summary>
                <p className="whitespace-pre-line px-5 pb-4 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{it.b}</p>
              </details>
            ))}
          </div>
        </section>
      );
    case "video":
      return (
        <section className={`${outer} max-w-4xl`}>
          <Title>{b.title}</Title>
          <div className="overflow-hidden" style={{ borderRadius: "var(--radius-3xl)", boxShadow: "var(--shadow-md)", aspectRatio: "16 / 9", background: "#000" }}>
            <iframe src={b.url} title={b.title || "Video"} loading="lazy" className="h-full w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
          </div>
        </section>
      );
    case "quote":
      return (
        <section className={`${outer} max-w-3xl text-center`}>
          <blockquote className="display text-2xl font-semibold leading-snug sm:text-3xl" style={{ color: "var(--primary)" }}>
            <span aria-hidden style={{ color: "var(--accent)" }}>“</span>{b.body}<span aria-hidden style={{ color: "var(--accent)" }}>”</span>
          </blockquote>
          {b.who && <p className="mt-3 text-sm font-semibold" style={{ color: "var(--muted)" }}>— {b.who}</p>}
        </section>
      );
    case "banner":
      return (
        <section className={outer}>
          <div className="px-6 py-10 text-center text-white sm:px-12" style={{ background: TONE[b.tone ?? "primary"], borderRadius: "var(--radius-3xl)" }}>
            <h2 className="display mx-auto max-w-2xl text-2xl font-bold sm:text-3xl">{b.title}</h2>
            {b.body && <p className="mx-auto mt-2 max-w-xl text-white/85">{b.body}</p>}
            {b.ctaHref && b.ctaLabel && <div className="mt-5"><Cta href={b.ctaHref} label={b.ctaLabel} solid /></div>}
          </div>
        </section>
      );
  }
}
