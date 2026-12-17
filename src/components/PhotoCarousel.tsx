"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TONES, type SlideTone } from "@/lib/carousel";

export type PhotoSlide = { id: string; title: string; subtitle?: string; image?: string; tone: SlideTone; ctaLabel?: string; ctaHref?: string };

// Carousel foto lebar penuh di bagian depan situs. Foto diatur admin (Kelola → Beranda → Carousel).
// Ganti otomatis (berhenti saat disorot/disentuh, dan mati bila "reduced motion"), panah & titik, tanpa pustaka.
export function PhotoCarousel({ slides, autoplay, intervalSec, tall, labels }: {
  slides: PhotoSlide[]; autoplay: boolean; intervalSec: number; tall: boolean; labels: { prev: string; next: string; goTo: string };
}) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = slides.length;
  useEffect(() => { setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (!autoplay || reduced || paused || n < 2) return;
    const t = setInterval(() => { if (!document.hidden) setI((x) => (x + 1) % n); }, intervalSec * 1000);
    return () => clearInterval(t);
  }, [autoplay, reduced, paused, n, intervalSec]);
  if (n === 0) return null;
  const go = (k: number) => setI((k + n) % n);

  return (
    <section className={`photo-car relative isolate overflow-hidden ${tall ? "h-[26rem] sm:h-[32rem]" : "h-[18rem] sm:h-[22rem]"}`} role="region" aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} onTouchStart={() => setPaused(true)}>
      {slides.map((s, k) => (
        <article key={s.id} aria-hidden={k !== i} aria-roledescription="slide" aria-label={`${k + 1} / ${n}`}
          className="absolute inset-0 transition-opacity duration-700" style={{ opacity: k === i ? 1 : 0, pointerEvents: k === i ? "auto" : "none", background: TONES[s.tone].css }}>
          {s.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.image} alt="" className="absolute inset-0 h-full w-full object-cover" loading={k === 0 ? "eager" : "lazy"} />}
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.05) 35%, rgba(0,0,0,.72))" }} />
          <div className="absolute inset-x-0 bottom-0 pb-14 text-white sm:pb-16">
            <div className="mx-auto max-w-6xl px-4">
              <h2 className="display max-w-2xl text-2xl font-bold leading-tight sm:text-4xl" style={{ textShadow: "0 2px 14px rgba(0,0,0,.55)" }}>{s.title}</h2>
              {s.subtitle && <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base" style={{ textShadow: "0 1px 8px rgba(0,0,0,.6)" }}>{s.subtitle}</p>}
              {s.ctaHref && s.ctaLabel && <Link href={s.ctaHref} tabIndex={k === i ? 0 : -1} className="shape-btn mt-4 inline-block bg-white px-5 py-2.5 text-sm font-bold" style={{ color: "var(--primary-dark)" }}>{s.ctaLabel}</Link>}
            </div>
          </div>
        </article>
      ))}
      {n > 1 && (
        <>
          <button type="button" onClick={() => go(i - 1)} aria-label={labels.prev} className="car-arrow absolute left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/60 bg-black/30 text-xl text-white backdrop-blur-sm hover:bg-black/50 sm:flex">‹</button>
          <button type="button" onClick={() => go(i + 1)} aria-label={labels.next} className="car-arrow absolute right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/60 bg-black/30 text-xl text-white backdrop-blur-sm hover:bg-black/50 sm:flex">›</button>
          <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center gap-1.5 sm:bottom-7">
            {slides.map((s, k) => (
              <button key={s.id} type="button" onClick={() => go(k)} aria-label={`${labels.goTo} ${k + 1}`} aria-current={k === i} className="h-1.5 transition-all" style={{ width: k === i ? 34 : 20, background: k === i ? "var(--accent)" : "rgba(255,255,255,.55)" }} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
