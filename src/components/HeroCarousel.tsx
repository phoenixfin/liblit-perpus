"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookCover } from "./BookCover";
import { Icon } from "./Icon";
import { TONES, type SlideTone } from "@/lib/carousel";

export type ResolvedSlide = {
  id: string; title: string; subtitle?: string; badge?: string; tone: SlideTone; align: "left" | "center";
  image?: string; ctaLabel?: string; ctaHref?: string;
  book?: { id: string; title: string; authors: string; coverUrl: string | null; available: number };
};

// Carousel sorotan beranda: geser/swipe (scroll-snap), panah, titik berprogres, autoplay yang berhenti saat
// disentuh/difokus/tab tersembunyi, dan mati bila pengguna memilih "reduced motion".
export function HeroCarousel({ slides, autoplay, intervalSec, height, labels, preview = false }: {
  slides: ResolvedSlide[]; autoplay: boolean; intervalSec: number; height: "compact" | "tall";
  labels: { prev: string; next: string; goTo: string; available: string; borrow: string };
  preview?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = slides.length;

  useEffect(() => { setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  const go = useCallback((k: number) => {
    const el = track.current; if (!el) return;
    const idx = (k + n) % n;
    el.scrollTo({ left: idx * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
    setI(idx);
  }, [n, reduced]);

  useEffect(() => {
    if (!autoplay || reduced || paused || n < 2) return;
    const t = setInterval(() => { if (!document.hidden) go(i + 1); }, intervalSec * 1000);
    return () => clearInterval(t);
  }, [autoplay, reduced, paused, n, i, intervalSec, go]);

  const onScroll = () => {
    const el = track.current; if (!el) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== i) setI(idx);
  };

  if (n === 0) return null;
  const h = height === "compact" ? "min-h-[15rem] sm:min-h-[17rem]" : "min-h-[22rem] sm:min-h-[26rem]";

  return (
    <div className="group/car relative overflow-hidden rounded-3xl" style={{ boxShadow: "var(--shadow-lg)" }} role="region" aria-roledescription="carousel" aria-label="Sorotan"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} onTouchStart={() => setPaused(true)}>
      <div ref={track} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((s, k) => {
          const center = s.align === "center";
          return (
            <article key={s.id} className={`relative isolate flex w-full shrink-0 snap-start items-center text-white ${h}`} aria-roledescription="slide" aria-label={`${k + 1} / ${n}`}
              aria-hidden={k !== i} style={{ background: TONES[s.tone].css }}>
              {s.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" loading={k === 0 ? "eager" : "lazy"} />
              )}
              <span className="absolute inset-0 -z-10" style={{ background: s.image ? "linear-gradient(90deg, rgba(10,8,6,.78), rgba(10,8,6,.35) 60%, rgba(10,8,6,.15))" : "radial-gradient(700px 300px at 85% 0%, rgba(255,255,255,.16), transparent 60%)" }} />
              <div className={`mx-auto grid w-full max-w-5xl items-center gap-8 px-8 py-10 sm:px-14 ${s.book ? "md:grid-cols-[1.4fr_1fr]" : ""} ${center ? "text-center" : ""}`}>
                <div className={center && !s.book ? "mx-auto max-w-2xl" : "max-w-xl"}>
                  {s.badge && <span className="mb-3 inline-block rounded-full bg-white/18 px-3 py-1 text-[11px] font-bold uppercase tracking-[.14em] backdrop-blur" style={{ background: "rgba(255,255,255,.18)" }}>{s.badge}</span>}
                  <h3 className="display text-3xl font-bold leading-[1.1] sm:text-4xl lg:text-[2.6rem]">{s.title}</h3>
                  {s.subtitle && <p className="mt-3 text-base leading-relaxed text-white/85 sm:text-lg">{s.subtitle}</p>}
                  {s.ctaHref && s.ctaLabel && (
                    <Link href={preview ? "#" : s.ctaHref} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold transition-transform hover:scale-[1.04]" style={{ color: "var(--primary-dark)" }} tabIndex={k === i ? 0 : -1}>
                      {s.ctaLabel} <Icon name="arrow" size={16} />
                    </Link>
                  )}
                </div>
                {s.book && (
                  <Link href={preview ? "#" : `/buku/${s.book.id}`} className="mx-auto hidden md:block" tabIndex={k === i ? 0 : -1} aria-label={s.book.title}>
                    <span className="relative block w-40 rotate-[3deg] transition-transform hover:rotate-0 lg:w-48">
                      <BookCover resolved title={s.book.title} authors={s.book.authors} coverUrl={s.book.coverUrl} size="fluid" className="!shadow-[0_30px_50px_-15px_rgba(0,0,0,.7)]" />
                      <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[11px] font-bold shadow-lg" style={{ color: s.book.available > 0 ? "var(--success)" : "var(--muted)" }}>
                        {s.book.available > 0 ? labels.available : labels.borrow}
                      </span>
                    </span>
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {n > 1 && (
        <>
          <button type="button" onClick={() => go(i - 1)} aria-label={labels.prev} className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white opacity-0 backdrop-blur transition-opacity hover:bg-black/55 group-hover/car:opacity-100 focus:opacity-100 md:flex">
            <Icon name="arrow" size={20} className="rotate-180" />
          </button>
          <button type="button" onClick={() => go(i + 1)} aria-label={labels.next} className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white opacity-0 backdrop-blur transition-opacity hover:bg-black/55 group-hover/car:opacity-100 focus:opacity-100 md:flex">
            <Icon name="arrow" size={20} />
          </button>
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2">
            {slides.map((s, k) => (
              <button key={s.id} type="button" onClick={() => go(k)} aria-label={`${labels.goTo} ${k + 1}`} aria-current={k === i}
                className="relative h-1.5 overflow-hidden rounded-full bg-white/35 transition-all" style={{ width: k === i ? 36 : 10 }}>
                {k === i && (
                  <span key={`${i}-${paused}`} className="absolute inset-y-0 left-0 rounded-full bg-white"
                    style={autoplay && !reduced && !paused ? { width: "100%", animation: `fill ${intervalSec}s linear` } : { width: "100%" }} />
                )}
              </button>
            ))}
          </div>
        </>
      )}
      <style>{`@keyframes fill { from { transform: translateX(-100%); } to { transform: none; } }`}</style>
    </div>
  );
}
