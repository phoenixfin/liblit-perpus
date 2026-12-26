import Link from "next/link";
import { getConfig, getHome, getEvents, getCards } from "@/lib/hub";
import { asset } from "@/lib/asset";
import { cleanCarousel } from "@/lib/carousel";
import { cleanHome, hasContact, type SectionKey, type ServiceKey } from "@/lib/homeconfig";
import { cleanDesign } from "@/lib/design";
import { BlockView } from "@/components/Blocks";
import { HeroCarousel, type ResolvedSlide } from "@/components/HeroCarousel";
import { PhotoCarousel } from "@/components/PhotoCarousel";
import { getT } from "@/lib/i18n";
import { BookCover } from "@/components/BookCover";
import { BookCard } from "@/components/BookCard";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

const DDC = ["Karya umum", "Filsafat & psikologi", "Agama", "Ilmu sosial", "Bahasa", "Sains", "Teknologi", "Seni & olahraga", "Sastra", "Sejarah & geografi"];
const DDC_HUE = [210, 265, 160, 28, 190, 140, 15, 330, 345, 45];

function SectionHead({ eyebrow, title, href, more }: { eyebrow?: string; title: string; href?: string; more?: string }) {
  return (
    <div className="sec-head mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="section-title mt-1">{title}</h2>
      </div>
      {href && more && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--primary)" }}>
          {more} <Icon name="arrow" size={16} />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [cfg, home, t, agenda] = await Promise.all([getConfig(), getHome(), getT(), getEvents().then((r) => r.events.slice(0, 3)).catch(() => [])]);
  const name = cfg.theme.name || cfg.library.name;
  const hc = cleanHome(cfg.theme.home);
  const dz = cleanDesign(cfg.theme);
  const photo = dz.heroLayout === "photo";
  const plain = dz.heroLayout === "plain";
  const centered = dz.heroLayout === "centered";
  const compact = dz.heroLayout === "compact";
  const s = home.stats;
  const n = (v: number) => v.toLocaleString("id-ID");
  const availL = t("Tersedia");
  const outL = t("home.allOut");
  const topDdc = home.ddc.map((c, d) => ({ d, c })).filter((x) => x.c > 0).sort((a, b) => b.c - a.c).slice(0, 5);
  const fan = home.newest.slice(0, 3);
  const showFan = dz.heroLayout === "split" && hc.showHeroCovers && fan.length > 0;
  const heroImg = asset(hc.heroImage);

  // ---- carousel sorotan: slide buatan admin, atau slide otomatis dari data bila belum diatur ----
  const cc = cleanCarousel(cfg.theme.carousel);
  const bookOf = (c?: { id: string; title: string; authors: string; coverUrl: string | null; available: number }) =>
    c ? { id: c.id, title: c.title, authors: c.authors, coverUrl: asset(c.coverUrl) ?? null, available: c.available } : undefined;
  let slides: ResolvedSlide[] = [];
  if (cc.enabled) {
    if (cc.slides.length) {
      const cards = await getCards([...new Set(cc.slides.map((x) => x.bookId).filter((x): x is string => !!x))]);
      slides = cc.slides.map((x) => ({
        id: x.id, title: x.title, subtitle: x.subtitle, badge: x.badge, tone: x.tone, align: x.align, image: asset(x.image),
        ctaLabel: x.ctaLabel, ctaHref: x.ctaHref, book: bookOf(cards.find((c) => c.id === x.bookId)),
      }));
    } else {
      const top = home.popular[0];
      const shelf = home.shelves[0];
      slides = [
        home.newest[0] && { id: "d-new", badge: t("Baru di rak"), title: t("Koleksi terbaru kami sudah tiba"), subtitle: t("Jelajahi buku-buku yang baru masuk ke rak {name}.", { name }), tone: "primary" as const, align: "left" as const, ctaLabel: t("Lihat koleksi baru"), ctaHref: "/katalog?sort=newest", book: bookOf(home.newest[0]) },
        top && { id: "d-pop", badge: t("Favorit pembaca"), title: t("Paling sering dipinjam: {title}", { title: top.title }), subtitle: t("Dipinjam {n} kali — lihat daftar bacaan terpopuler lainnya.", { n: top.loans }), tone: "sunset" as const, align: "left" as const, ctaLabel: t("Lihat yang terpopuler"), ctaHref: "/katalog?sort=popular", book: bookOf(top) },
        shelf && { id: "d-shelf", badge: t("Pilihan pustakawan"), title: shelf.title, subtitle: shelf.description ?? undefined, tone: "ocean" as const, align: "left" as const, ctaLabel: t("Buka rak ini"), ctaHref: `/rak/${shelf.id}`, book: bookOf(shelf.covers[0] && { ...shelf.covers[0] }) },
        { id: "d-sug", badge: t("Layanan"), title: t("Belum menemukan bukumu?"), subtitle: t("Usulkan judul yang kamu cari. Pustakawan meninjau setiap usulan."), tone: "accent" as const, align: "center" as const, ctaLabel: t("Usulkan buku"), ctaHref: "/usulkan" },
      ].filter(Boolean) as ResolvedSlide[];
    }
  }

  const allFeatures: { key: ServiceKey; href: string; icon: React.ComponentProps<typeof Icon>["name"]; title: string; desc: string }[] = [
    { key: "catalog", href: "/katalog", icon: "search", title: t("Cari katalog"), desc: t("Telusuri {n} judul berdasarkan judul, penulis, atau subjek.", { n: n(s.titles) }) },
    { key: "newest", href: "/katalog?sort=newest", icon: "sparkles", title: t("Koleksi baru"), desc: t("Buku yang baru saja masuk ke rak kami.") },
    { key: "popular", href: "/katalog?sort=popular", icon: "flame", title: t("Terpopuler"), desc: t("Yang paling sering dipinjam pembaca lain.") },
    { key: "shelves", href: "/rak", icon: "layers", title: t("nav.shelves"), desc: t("Daftar bacaan tematik pilihan pustakawan.") },
    { key: "suggest", href: "/usulkan", icon: "bulb", title: t("Usulkan buku"), desc: t("Belum ada di rak? Usulkan agar kami adakan.") },
    { key: "guest", href: "/checkin", icon: "pen", title: t("nav.guest"), desc: t("Check-in kunjunganmu dan kumpulkan cap paspor.") },
    { key: "account", href: "/akun", icon: "user", title: t("Akun saya"), desc: t("Pinjaman, perpanjangan, dan reservasi buku.") },
    { key: "kiosk", href: "/kiosk", icon: "scan", title: t("home.f.kiosk"), desc: t("Pinjam sendiri dengan kartu anggota dan PIN.") },
  ];
  const features = allFeatures.filter((f) => hc.services.includes(f.key));

  const sections: Record<SectionKey, React.ReactNode> = {
    carousel: !photo && slides.length > 0 && (
      <section className="sec mx-auto max-w-6xl px-4" key="carousel">
        <HeroCarousel slides={slides} autoplay={cc.autoplay} intervalSec={cc.intervalSec} height={cc.height}
          labels={{ prev: t("Sebelumnya"), next: t("Berikutnya"), goTo: t("Ke slide"), available: t("Tersedia — pinjam sekarang"), borrow: t("Lihat detail") }} />
      </section>
    ),

    services: features.length > 0 && (
      <section className="sec mx-auto max-w-6xl px-4" key="services">
        <SectionHead eyebrow={t("Layanan")} title={t("Apa yang ingin kamu lakukan?")} />
        {dz.tiles === "cards" && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {features.map((f) => (
              <Link key={f.href} href={f.href} className="tile lift group block !p-4 sm:!p-5">
                <span className="tile-ico flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name={f.icon} size={24} /></span>
                <p className="display mt-3 flex items-center justify-between text-base font-bold sm:mt-4 sm:text-lg">{f.title}<Icon name="arrow" size={16} className="opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" /></p>
                <p className="mt-1 hidden text-sm leading-relaxed sm:block" style={{ color: "var(--muted)" }}>{f.desc}</p>
              </Link>
            ))}
          </div>
        )}
        {dz.tiles === "rows" && (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Link key={f.href} href={f.href} className="svc-row group">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name={f.icon} size={20} /></span>
                <span className="min-w-0 flex-1"><span className="display block font-bold leading-tight">{f.title}</span><span className="line-clamp-1 block text-xs" style={{ color: "var(--muted)" }}>{f.desc}</span></span>
                <Icon name="arrow" size={16} className="shrink-0 opacity-40 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        )}
        {dz.tiles === "drawers" && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {features.map((f, k) => (
              <Link key={f.href} href={f.href} className="drawer group block">
                <span className="drawer-no">{t("LACI")} {String(k + 1).padStart(2, "0")}</span>
                <span className="drawer-plate"><b className="display block text-base leading-tight">{f.title}</b><small className="mt-0.5 hidden text-[11px] leading-snug sm:block" style={{ color: "var(--muted)" }}>{f.desc}</small></span>
                <span className="drawer-knob" aria-hidden />
              </Link>
            ))}
          </div>
        )}
        {dz.tiles === "plain" && (
          <div className="grid gap-x-10 sm:grid-cols-2">
            {features.map((f) => (
              <Link key={f.href} href={f.href} className="svc-plain group">
                <span><span className="svc-title display text-lg font-bold">{f.title}</span><span className="block text-sm" style={{ color: "var(--muted)" }}>{f.desc}</span></span>
                <Icon name="arrow" size={16} className="shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        )}
      </section>
    ),

    newest: home.newest.length > 0 && (
      <section className="sec mx-auto max-w-6xl px-4" key="newest">
        <SectionHead eyebrow={t("Baru di rak")} title={t("Koleksi terbaru")} href="/katalog?sort=newest" more={t("Lihat semua")} />
        {dz.shelf ? (
          <div className="shelf-wrap">
            <div className="shelf-row">
              {home.newest.slice(0, 10).map((b, k) => (
                <Link key={b.id} href={`/buku/${b.id}`} className="shelf-book group" title={b.title}>
                  <BookCover title={b.title} authors={b.authors} coverUrl={b.coverUrl} size="fluid" className="!rounded-[2px] !shadow-[3px_3px_8px_rgba(0,0,0,.4)]" />
                  <span className="shelf-call mono">{b.publishYear ?? `${(k % 9) + 1}00`}</span>
                </Link>
              ))}
            </div>
            <div className="plank" aria-hidden />
          </div>
        ) : (
          <div className="hscroll">
            {home.newest.map((b) => <BookCard key={b.id} b={b} availLabel={availL} outLabel={outL} />)}
          </div>
        )}
      </section>
    ),

    subjects: (
      <section className="sec mx-auto max-w-6xl px-4" key="subjects">
        <SectionHead eyebrow={t("Jelajah")} title={t("Telusuri berdasarkan subjek")} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {DDC.map((label, d) => (
            <Link key={d} href={`/katalog?ddc=${d}`} className="lift group relative overflow-hidden rounded-2xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--line)" }}>
              <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: `hsl(${DDC_HUE[d]} 55% 48%)` }} />
              <span className="display absolute -bottom-3 right-1 text-6xl font-bold opacity-[.07]">{d}00</span>
              <p className="pl-2 text-sm font-semibold leading-snug">{t(label)}</p>
              <p className="mt-1 pl-2 text-xs" style={{ color: "var(--muted)" }}>{t("{n} judul", { n: n(home.ddc[d]) })}</p>
            </Link>
          ))}
        </div>
      </section>
    ),

    popular: (home.popular.length > 0 || home.shelves.length > 0) && (
      <section className={`sec mx-auto grid max-w-6xl gap-10 px-4 ${home.popular.length > 0 ? "lg:grid-cols-[1.1fr_1fr]" : ""}`} key="popular">
        {home.popular.length > 0 && (
          <div>
            <SectionHead eyebrow={t("Favorit pembaca")} title={t("Paling sering dipinjam")} href="/katalog?sort=popular" more={t("Lihat semua")} />
            <ol className="space-y-2.5">
              {home.popular.slice(0, 6).map((b, i) => (
                <li key={b.id}>
                  <Link href={`/buku/${b.id}`} className="lift flex items-center gap-4 rounded-2xl border p-3 pr-5" style={{ background: "var(--surface)", borderColor: "var(--line)" }}>
                    <span className="display w-7 shrink-0 text-center text-2xl font-bold" style={{ color: i < 3 ? "var(--accent)" : "var(--muted)" }}>{i + 1}</span>
                    <BookCover title={b.title} authors={b.authors} coverUrl={b.coverUrl} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="display line-clamp-2 block text-base font-semibold leading-snug">{b.title}</span>
                      <span className="mt-0.5 line-clamp-1 block text-xs" style={{ color: "var(--muted)" }}>{b.authors || "—"}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="display block text-lg font-bold" style={{ color: "var(--primary)" }}>{b.loans}×</span>
                      <span className="block text-[10px] uppercase tracking-wider" style={{ color: "var(--muted)" }}>{t("dipinjam")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div>
          <SectionHead eyebrow={t("Pilihan pustakawan")} title={t("nav.shelves")} href="/rak" more={t("Semua rak")} />
          {home.shelves.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center text-sm" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
              {t("Rak pilihan akan muncul di sini setelah pustakawan menyusunnya.")}
            </div>
          ) : (
            <div className="space-y-3">
              {home.shelves.slice(0, 4).map((sh) => (
                <Link key={sh.id} href={`/rak/${sh.id}`} className="lift flex items-center gap-4 rounded-2xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--line)" }}>
                  <span className="relative h-20 w-24 shrink-0">
                    {sh.covers.slice(0, 3).map((c, i) => (
                      <span key={c.id} className="absolute bottom-0" style={{ left: `${i * 26}%`, width: "42%", zIndex: 3 - i, transform: `rotate(${(i - 1) * 5}deg)` }}>
                        <BookCover title={c.title} authors={c.authors} coverUrl={c.coverUrl} size="fluid" />
                      </span>
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="display block text-lg font-bold leading-snug">{sh.title}</span>
                    <span className="line-clamp-2 block text-sm" style={{ color: "var(--muted)" }}>{sh.description || t("{n} judul", { n: sh.count })}</span>
                    <span className="mt-1 block text-xs font-semibold" style={{ color: "var(--primary)" }}>{t("{n} judul", { n: sh.count })}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    ),

    news: home.news.length > 0 && (
      <section className="sec mx-auto max-w-6xl px-4" key="news">
        <SectionHead eyebrow={t("Kabar")} title={t("Info & pengumuman")} />
        <div className="grid gap-4 md:grid-cols-3">
          {home.news.map((nw) => (
            <article key={nw.id} className="tile">
              <p className="text-xs" style={{ color: "var(--muted)" }}>{new Date(nw.at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
              <h3 className="display mt-1 text-lg font-bold leading-snug">{nw.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm" style={{ color: "var(--muted)" }}>{nw.excerpt}</p>
            </article>
          ))}
        </div>
      </section>
    ),

    about: !!hc.aboutText && (
      <section className="sec mx-auto max-w-3xl px-4 text-center" key="about">
        <p className="eyebrow">{t("Tentang kami")}</p>
        <h2 className="section-title mt-1">{hc.aboutTitle ?? t("Tentang {name}", { name })}</h2>
        <p className="mt-4 whitespace-pre-line text-lg leading-relaxed" style={{ color: "var(--muted)" }}>{hc.aboutText}</p>
      </section>
    ),

    visit: hasContact(hc.contact) && (
      <section className="sec mx-auto max-w-6xl px-4" key="visit">
        <SectionHead eyebrow={t("Datang berkunjung")} title={t("Kunjungi kami")} />
        <div className="grid gap-4 md:grid-cols-3">
          {(hc.contact.address || hc.contact.mapUrl) && (
            <div className="tile">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name="pin" size={22} /></span>
              <p className="display mt-3 text-lg font-bold">{t("Alamat")}</p>
              {hc.contact.address && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{hc.contact.address}</p>}
              {hc.contact.mapUrl && <a href={hc.contact.mapUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--primary)" }}>{t("Buka peta")} <Icon name="arrow" size={14} /></a>}
            </div>
          )}
          {hc.contact.hours && (
            <div className="tile">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name="clock" size={22} /></span>
              <p className="display mt-3 text-lg font-bold">{t("Jam buka")}</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{hc.contact.hours}</p>
            </div>
          )}
          {(hc.contact.phone || hc.contact.whatsapp || hc.contact.email || hc.contact.instagram) && (
            <div className="tile">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name="chat" size={22} /></span>
              <p className="display mt-3 text-lg font-bold">{t("Hubungi kami")}</p>
              <ul className="mt-1 space-y-1 text-sm" style={{ color: "var(--muted)" }}>
                {hc.contact.phone && <li><a href={`tel:${hc.contact.phone.replace(/[^\d+]/g, "")}`} className="hover:underline">{hc.contact.phone}</a></li>}
                {hc.contact.whatsapp && <li><a href={`https://wa.me/${hc.contact.whatsapp}`} target="_blank" rel="noreferrer" className="hover:underline">WhatsApp +{hc.contact.whatsapp}</a></li>}
                {hc.contact.email && <li><a href={`mailto:${hc.contact.email}`} className="hover:underline">{hc.contact.email}</a></li>}
                {hc.contact.instagram && <li><a href={`https://instagram.com/${hc.contact.instagram}`} target="_blank" rel="noreferrer" className="hover:underline">Instagram @{hc.contact.instagram}</a></li>}
              </ul>
            </div>
          )}
        </div>
      </section>
    ),

    cta: (
      <section className="sec mx-auto max-w-6xl px-4" key="cta">
        <div className="hero rounded-3xl px-6 py-12 text-center sm:px-12">
          <h2 className="display mx-auto max-w-2xl text-3xl font-bold sm:text-4xl">{hc.ctaTitle ?? t("Belum menemukan bukumu?")}</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">{hc.ctaText ?? t("Usulkan judul yang kamu cari. Pustakawan meninjau setiap usulan dan mengabarimu bila bukunya sudah tersedia.")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/usulkan" className="shape-btn bg-white px-7 py-3 text-sm font-bold transition-transform hover:scale-[1.04]" style={{ color: "var(--primary-dark)" }}>{t("Usulkan buku")}</Link>
            <Link href="/akun" className="glass shape-btn px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-white/25">{t("Masuk ke akun anggota")}</Link>
          </div>
        </div>
      </section>
    ),
  };

  return (
    <div>
      {/* ============ HERO ============ */}
      {photo ? (
        <>
          {slides.length > 0 ? (
            <PhotoCarousel slides={slides.map((x) => ({ id: x.id, title: x.title, subtitle: x.subtitle, image: x.image, tone: x.tone, ctaLabel: x.ctaLabel, ctaHref: x.ctaHref }))}
              autoplay={cc.autoplay} intervalSec={cc.intervalSec} tall={cc.height === "tall"} labels={{ prev: t("Sebelumnya"), next: t("Berikutnya"), goTo: t("Ke slide") }} />
          ) : (
            <div className="hero-plain" style={{ height: "4rem" }} />
          )}
          <section className={`search-block relative z-10 mx-auto max-w-3xl px-4 ${slides.length && dz.search === "card" ? "-mt-10" : "mt-8"}`}>
            <div className={dz.search === "card" ? "cardcat" : `search-plain ${dz.headAlign === "center" ? "text-center" : ""}`}>
              {dz.search === "card" && <p className="cardcat-call mono">{t("Cari di katalog")} · 000–999</p>}
              <h1 className="display text-2xl font-bold leading-tight sm:text-3xl">{hc.heroTitle ?? <>{t("Temukan bacaan berikutnya di")} {name}</>}</h1>
              <form action="/katalog" className="mt-3">
                <div className={dz.search === "card" ? "cardcat-field" : "shape-btn flex items-center gap-2 p-1.5 pl-5"} style={dz.search === "card" ? undefined : { background: "var(--surface)", border: "1px solid var(--line)", boxShadow: "var(--shadow-md)", color: "var(--ink)" }}>
                  {dz.search !== "card" && <Icon name="search" className="shrink-0 opacity-50" />}
                  <input type="search" name="q" placeholder={t("home.placeholder")} className={`min-w-0 flex-1 bg-transparent py-3 text-base outline-none ${dz.search === "card" ? "mono" : ""}`} aria-label={t("home.search")} />
                  <button className="shape-btn px-6 py-3 text-sm font-bold text-white" style={{ background: dz.search === "card" ? "var(--primary)" : "var(--accent)" }} type="submit">{t("home.search")}</button>
                </div>
              </form>
              {topDdc.length > 0 && (
                <div className={`mt-3 flex flex-wrap items-center gap-1.5 text-xs ${dz.headAlign === "center" && dz.search !== "card" ? "justify-center" : ""}`}>
                  {topDdc.map((x) => <Link key={x.d} href={`/katalog?ddc=${x.d}`} className="ddc-tab mono">{x.d}00 {t(DDC[x.d])}</Link>)}
                </div>
              )}
            </div>
          </section>
        </>
      ) : (
      <section className={plain ? "hero-plain" : `hero ${hc.heroStyle === "solid" ? "hero-solid" : hc.heroStyle === "image" && heroImg ? "hero-image" : ""}`}
          style={!plain && hc.heroStyle === "image" && heroImg ? ({ ["--hero-img" as string]: `url("${heroImg}")` } as React.CSSProperties) : undefined}>
          <div className={`mx-auto grid max-w-6xl items-center gap-10 px-4 ${compact ? "pt-8 sm:pt-10" : "pt-12 sm:pt-16 lg:pt-20"} ${hc.showStats && !plain ? (compact ? "pb-20" : "pb-24 lg:pb-28") : compact ? "pb-8" : "pb-14 lg:pb-20"} ${showFan ? "lg:grid-cols-[1.25fr_1fr]" : ""}`}>
            <div className={centered ? "text-center" : ""}>
              <p className={`eyebrow rise ${plain ? "" : "!text-white/70"}`}>{cfg.library.kecamatan ? `${t("Perpustakaan komunitas")} · ${cfg.library.kecamatan}` : t("Perpustakaan komunitas")}</p>
              <h1 className={`display rise rise-2 mt-3 font-bold leading-[1.08] ${compact ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl lg:text-6xl"}`}>
                {hc.heroTitle ?? <>{t("Temukan bacaan berikutnya di")} <span style={{ color: plain ? "var(--primary)" : "color-mix(in srgb, var(--accent) 70%, #fff)" }}>{name}</span></>}
              </h1>
              <p className={`rise rise-3 mt-5 max-w-xl text-lg leading-relaxed ${centered ? "mx-auto" : ""} ${plain ? "" : "text-white/80"}`} style={plain ? { color: "var(--muted)" } : undefined}>
                {hc.heroSubtitle || cfg.theme.tagline || t("footer.blurb")}
              </p>
              <form action="/katalog" className={`rise rise-3 mt-8 max-w-xl ${centered ? "mx-auto" : ""}`}>
                <div className="shape-btn flex items-center gap-2 p-1.5 pl-5" style={plain ? { background: "var(--surface)", border: "1px solid var(--line)", boxShadow: "var(--shadow-md)", color: "var(--ink)" } : { background: "#fff", boxShadow: "0 25px 50px -12px rgba(0,0,0,.25)", color: "var(--ink)" }}>
                  <Icon name="search" className="shrink-0 opacity-50" />
                  <input type="search" name="q" placeholder={t("home.placeholder")} className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none" aria-label={t("home.search")} />
                  <button className="shape-btn px-7 py-3 text-sm font-bold text-white transition-transform hover:scale-[1.03]" style={{ background: "var(--accent)" }} type="submit">{t("home.search")}</button>
                </div>
              </form>
              {topDdc.length > 0 && !compact && (
                <div className={`rise rise-4 mt-5 flex flex-wrap items-center gap-2 text-[13px] ${centered ? "justify-center" : ""}`}>
                  <span className={plain ? "" : "text-white/60"} style={plain ? { color: "var(--muted)" } : undefined}>{t("Populer:")}</span>
                  {topDdc.map((x) => (
                    <Link key={x.d} href={`/katalog?ddc=${x.d}`} className={`rounded-full px-3 py-1 transition-colors ${plain ? "border hover:border-[color:var(--primary)]" : "glass text-white hover:bg-white/25"}`} style={plain ? { borderColor: "var(--line)" } : undefined}>{t(DDC[x.d])}</Link>
                  ))}
                </div>
              )}
            </div>
  
            {/* tumpukan sampul dekoratif */}
            {showFan && (
              <div className="relative mx-auto hidden h-[22rem] w-full max-w-sm lg:block" aria-hidden>
                {fan.map((b, i) => (
                  <div key={b.id} className="floaty absolute" style={{ ["--r" as string]: `${(i - 1) * 7}deg`, left: `${6 + i * 24}%`, top: `${(i === 1 ? 0 : 9) + (i === 2 ? 6 : 0)}%`, width: i === 1 ? "46%" : "40%", zIndex: i === 1 ? 3 : 2, animationDelay: `${i * 0.8}s`, transform: `rotate(${(i - 1) * 7}deg)` }}>
                    <BookCover title={b.title} authors={b.authors} coverUrl={b.coverUrl} size="fluid" className="!shadow-[0_24px_40px_-12px_rgba(0,0,0,.55)]" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
        )}

      {/* ============ STATISTIK ============ */}
      {hc.showStats && (
        <section className={`relative z-10 mx-auto max-w-6xl px-4 ${plain || photo ? "mt-10" : compact ? "-mt-12" : "-mt-14"}`}>
          {dz.stats === "slip" ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[[s.titles, t("Judul koleksi")], [s.copies, t("Eksemplar")], [s.members, t("Anggota")], [s.loansYear, t("Peminjaman 12 bulan")]].map(([v, l]) => (
                <div key={String(l)} className="slip"><span className="slip-ring" aria-hidden /><p className="slip-k mono">{l}</p><p className="slip-v mono">{n(v as number)}</p></div>
              ))}
            </div>
          ) : (
          <div className="grid grid-cols-2 gap-px overflow-hidden border lg:grid-cols-4" style={{ background: "var(--line)", borderColor: "var(--line)", borderRadius: "var(--radius-2xl)", boxShadow: dz.cards === "shadow" ? "var(--shadow-md)" : "none" }}>
            {[
              { v: s.titles, l: t("Judul koleksi"), i: "book" as const },
              { v: s.copies, l: t("Eksemplar"), i: "layers" as const },
              { v: s.members, l: t("Anggota"), i: "users" as const },
              { v: s.loansYear, l: t("Peminjaman 12 bulan"), i: "history" as const },
            ].map((x) => (
              <div key={x.l} className="flex items-center gap-4 p-5 sm:p-6" style={{ background: "var(--surface)" }}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><Icon name={x.i} size={22} /></span>
                <div>
                  <p className="display text-2xl font-bold leading-none sm:text-3xl">{n(x.v)}</p>
                  <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{x.l}</p>
                </div>
              </div>
            ))}
          </div>
          )}
        </section>
      )}

      {/* bagian lain: urutan & tampil/sembunyi diatur perpus (Kelola → Beranda) */}
      {hc.sections.filter((x) => x.show).map((x) => {
        if (x.key.startsWith("block:")) {
          const b = hc.blocks.find((y) => `block:${y.id}` === x.key);
          return b ? <BlockView key={x.key} b={b} /> : null;
        }
        return sections[x.key as SectionKey] || null;
      })}

      {agenda.length > 0 && (
        <section className="sec mx-auto max-w-6xl px-4">
          <p className="eyebrow">{t("Agenda")}</p>
          <h2 className="section-title mt-1">{t("Kegiatan mendatang")}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {agenda.map((e) => (
              <article key={e.id} className="tile">
                <p className="text-xs font-semibold" style={{ color: "var(--accent)" }}>{new Date(e.startsAt).toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Jakarta" })}</p>
                <p className="display mt-2 text-lg font-bold">{e.title}</p>
                {e.location && <p className="text-sm" style={{ color: "var(--muted)" }}>{e.location}</p>}
                {e.description && <p className="mt-2 line-clamp-3 text-sm">{e.description}</p>}
                {e.url && <a href={e.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold" style={{ color: "var(--primary)" }}>{t("Info selengkapnya")}</a>}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
