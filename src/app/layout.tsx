import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getConfig } from "@/lib/hub";
import { themeVars, resolveColors } from "@/lib/theme";
import { cleanDesign, designAttrs, type NavKey } from "@/lib/design";
import { cleanPages } from "@/lib/blocks";
import { getT, getLocale } from "@/lib/i18n";
import { setLangAction } from "./lang-actions";
import { I18nProvider } from "@/components/I18n";
import { SiteNav } from "@/components/SiteNav";
import { Icon } from "@/components/Icon";
import { asset } from "@/lib/asset";
import { cleanHome, hasContact } from "@/lib/homeconfig";

// Ikon cadangan: kotak membulat warna utama tema + buku putih (data URI, tanpa berkas).
function bookIcon(primary: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${primary}"/><path d="M16 18h13c2 0 3 1 3 3v26c0-2-1-3-3-3H16zM48 18H35c-2 0-3 1-3 3v26c0-2 1-3 3-3h13z" fill="#fff"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const CENTRAL = "https://lib.literasibandung.id";
const API_SITE = "https://literasibandung.id";

// Judul, deskripsi, dan ikon tab mengikuti identitas perpus (bukan teks generik).
export async function generateMetadata(): Promise<Metadata> {
  try {
    const cfg = await getConfig();
    const name = cfg.theme.name || cfg.library.name;
    const d = cleanDesign(cfg.theme);
    const desc = cfg.theme.tagline || `Katalog koleksi ${name} — bagian dari jaringan Literasi Bandung.`;
    return {
      title: { default: name, template: `%s · ${name}` },
      description: desc,
      // Ikon tab: favicon khusus → logo perpus → ikon buku berwarna tema (SVG bawaan).
      icons: (() => {
        const icon = asset(d.faviconUrl) ?? asset(cfg.theme.logoUrl) ?? bookIcon(resolveColors(cfg.theme).primary);
        const apple = asset(cfg.theme.logoUrl) ?? asset(d.faviconUrl);
        return { icon, ...(apple ? { apple } : {}) };
      })(),
      openGraph: { title: name, description: desc, siteName: name, type: "website" },
    };
  } catch {
    return { title: "Katalog Perpustakaan" };
  }
}

const ANNOUNCE_TONE = {
  accent: { background: "var(--accent)", color: "#fff" },
  primary: { background: "var(--primary)", color: "#fff" },
  dark: { background: "#1c1712", color: "#f5e9dc" },
  light: { background: "color-mix(in srgb, var(--accent) 16%, var(--surface))", color: "var(--ink)" },
} as const;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let cfg;
  try {
    cfg = await getConfig();
  } catch {
    cfg = null;
  }

  if (!cfg) {
    // Kunci API belum diset / hub tak terjangkau — panduan singkat.
    return (
      <html lang="id">
        <body>
          <div className="mx-auto max-w-lg px-4 py-20 text-center">
            <p className="text-4xl">🔌</p>
            <h1 className="mt-3 text-xl font-bold">Situs perpus belum tersambung ke hub</h1>
            <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
              Pengurus: periksa berkas pengaturan (<code>HUB_API</code> dan <code>LIBRARY_KEY</code>) di hosting, lalu deploy ulang.
            </p>
            <p className="mt-4 text-sm"><a href={`${CENTRAL}/pasang/mulai`} className="font-semibold underline">Buka panduan pemasangan langkah demi langkah</a></p>
          </div>
        </body>
      </html>
    );
  }

  const name = cfg.theme.name || cfg.library.name;
  const contact = cleanHome(cfg.theme.home).contact;
  const d = cleanDesign(cfg.theme);
  const pages = cleanPages(cfg.theme.pages);
  const [t, locale] = await Promise.all([getT(), getLocale()]);

  const base: { key: NavKey; href: string; label: string }[] = [
    { key: "home", href: "/", label: t("nav.home") },
    { key: "catalog", href: "/katalog", label: t("nav.catalog") },
    { key: "shelves", href: "/rak", label: t("nav.shelves") },
    { key: "suggest", href: "/usulkan", label: t("nav.suggest") },
    { key: "guest", href: "/checkin", label: t("nav.guest") },
    { key: "account", href: "/akun", label: t("nav.account") },
  ];
  const nav = [
    ...base.filter((n) => !d.nav.hide.includes(n.key)).map((n) => ({ href: n.href, label: d.nav.labels[n.key] || n.label })),
    ...pages.filter((p) => p.nav).map((p) => ({ href: `/halaman/${p.slug}`, label: p.title })),
    ...d.nav.links,
  ];
  const footLinks = [...pages.filter((p) => p.footer).map((p) => ({ href: `/halaman/${p.slug}`, label: p.title })), ...d.footerLinks];
  const half = Math.ceil((nav.length - 1) / 2);
  const exploreLinks = nav.slice(1, 1 + half);
  const serviceLinks = nav.slice(1 + half);

  const logo = cfg.theme.logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset(cfg.theme.logoUrl)} alt="" className="brand-logo h-10 w-10 shrink-0 rounded-lg object-cover" />
  ) : (
    <span aria-hidden className="brand-logo flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: d.header === "bar" ? "rgba(255,255,255,.16)" : "linear-gradient(135deg, var(--primary), var(--primary-dark))" }}>
      <Icon name="book" size={22} />
    </span>
  );
  const onBar = d.header === "bar";
  const brand = (center = false) => (
    <Link href="/" className={`flex min-w-0 items-center gap-3 ${center ? "justify-center" : ""}`} aria-label={name}>
      {logo}
      {d.showName && (
        <span className={`min-w-0 leading-tight ${center ? "text-center" : ""}`}>
          <span className={`display block truncate font-bold ${center ? "text-2xl" : "text-[17px]"}`} style={onBar ? { color: "#fff" } : undefined}>{name}</span>
          {cfg.theme.tagline && <span className="block truncate text-[11px]" style={{ color: onBar ? "rgba(255,255,255,.7)" : "var(--muted)" }}>{cfg.theme.tagline}</span>}
        </span>
      )}
    </Link>
  );
  const langSwitch = (
    <form action={setLangAction} className="flex gap-0.5 rounded-full border p-0.5 text-[11px] font-bold" style={{ borderColor: onBar ? "rgba(255,255,255,.35)" : "var(--line)" }} aria-label={t("lang.label")}>
      {(["id", "en"] as const).map((l) => (
        <button key={l} name="lang" value={l} type="submit" className="rounded-full px-2 py-1 uppercase transition-colors"
          style={locale === l ? { background: onBar ? "#fff" : "var(--primary)", color: onBar ? "var(--primary-dark)" : "#fff" } : { color: onBar ? "rgba(255,255,255,.8)" : "var(--muted)" }}>{l}</button>
      ))}
    </form>
  );

  const foot = d.footer;
  const footStyle = foot === "light"
    ? { background: "var(--surface)", color: "var(--muted)", borderTop: "1px solid var(--line)" }
    : { background: "var(--primary-dark)", color: "rgba(255,255,255,.78)" };
  const headC = foot === "light" ? "var(--ink)" : "#fff";
  const soft = foot === "light" ? "var(--muted)" : "rgba(255,255,255,.55)";
  const linkCls = foot === "light" ? "hover:underline" : "hover:text-white";

  return (
    <html lang={locale} {...designAttrs(d)}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeVars(cfg.theme) }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">{t("nav.skip")}</a>

        {d.announce && (
          <div className="announce" style={ANNOUNCE_TONE[d.announce.tone]} role="note">
            {d.announce.href
              ? <a href={d.announce.href} {...(/^https?:/i.test(d.announce.href) ? { target: "_blank", rel: "noreferrer noopener" } : {})}>{d.announce.text}</a>
              : d.announce.text}
          </div>
        )}

        <header className={`${d.header === "centered" ? "relative" : "sticky top-0"} z-40 border-b backdrop-blur-md`}
          style={onBar
            ? { background: "var(--primary-dark)", borderColor: "rgba(255,255,255,.12)", color: "#fff" }
            : { background: "color-mix(in srgb, var(--surface) 88%, transparent)", borderColor: "var(--line)" }}>
          {d.header === "centered" ? (
            <div className="mx-auto max-w-6xl px-4 py-3">
              <div className="flex items-center justify-between gap-3 lg:justify-center">
                <div className="min-w-0 lg:flex-1 lg:text-center">{brand(true)}</div>
                <div className="flex items-center gap-2 lg:absolute lg:right-6"><div className="lg:hidden"><SiteNav items={nav} manageLabel={t("nav.manage")} mobileOnly /></div><span className="hidden lg:block">{langSwitch}</span></div>
              </div>
              <div className="mt-2 hidden justify-center lg:flex"><SiteNav items={nav} manageLabel={t("nav.manage")} desktopOnly center /></div>
            </div>
          ) : (
            <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
              {brand()}
              <SiteNav items={nav} manageLabel={t("nav.manage")} onDark={onBar} />
              <span className="ml-1">{langSwitch}</span>
            </div>
          )}
        </header>

        <main id="isi" className="flex-1">
          <I18nProvider locale={locale}>{children}</I18nProvider>
        </main>

        <footer className={`${foot === "minimal" ? "mt-14" : "mt-20"} text-sm`} style={footStyle}>
          {foot !== "minimal" && (
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <p className="display text-xl font-bold" style={{ color: headC }}>{name}</p>
                <p className="mt-2 max-w-sm leading-relaxed">{d.footerText || cfg.theme.tagline || t("footer.blurb")}</p>
                {cfg.library.kecamatan && <p className="mt-3 text-xs uppercase tracking-widest" style={{ color: soft }}>{cfg.library.kecamatan}</p>}
                {hasContact(contact) && (
                  <ul className="mt-4 space-y-1 text-[13px]">
                    {contact.address && <li className="whitespace-pre-line">{contact.address}</li>}
                    {contact.whatsapp && <li><a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer" className={linkCls}>WhatsApp +{contact.whatsapp}</a></li>}
                    {contact.email && <li><a href={`mailto:${contact.email}`} className={linkCls}>{contact.email}</a></li>}
                    {contact.instagram && <li><a href={`https://instagram.com/${contact.instagram}`} target="_blank" rel="noreferrer" className={linkCls}>Instagram @{contact.instagram}</a></li>}
                  </ul>
                )}
                <a href={API_SITE} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors" style={foot === "light" ? { borderColor: "var(--line)", background: "var(--primary-dark)" } : { borderColor: "rgba(255,255,255,.15)", background: "rgba(255,255,255,.05)" }} aria-label="Aliansi Perpustakaan Independen (API)">
                  <span className="text-[10px] font-semibold uppercase tracking-[.16em] text-white/50">Powered by</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset("/images/logo-api-white.png")} alt="API" className="h-7 w-auto" />
                  <span className="text-xs font-semibold leading-tight text-white/90">Aliansi Perpustakaan<br />Independen (API)</span>
                </a>
              </div>
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest" style={{ color: soft }}>{t("footer.explore")}</p>
                <ul className="space-y-2">
                  {exploreLinks.map((n) => <li key={n.href}><Link href={n.href} className={linkCls}>{n.label}</Link></li>)}
                  {footLinks.map((n) => <li key={n.href}>{/^https?:/i.test(n.href) ? <a href={n.href} target="_blank" rel="noreferrer noopener" className={linkCls}>{n.label}</a> : <Link href={n.href} className={linkCls}>{n.label}</Link>}</li>)}
                </ul>
              </div>
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest" style={{ color: soft }}>{t("footer.service")}</p>
                <ul className="space-y-2">
                  {serviceLinks.map((n) => <li key={n.href}><Link href={n.href} className={linkCls}>{n.label}</Link></li>)}
                  <li><Link href="/kiosk" className={linkCls}>{t("home.f.kiosk")}</Link></li>
                  <li><Link href="/kelola" className={linkCls}>{t("nav.manage")}</Link></li>
                </ul>
              </div>
            </div>
          )}
          <div className={foot === "dark" ? "border-t border-white/10" : foot === "light" ? "border-t" : "border-t"} style={foot === "dark" ? undefined : { borderColor: "var(--line)" }}>
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs" style={{ color: soft }}>
              <p>{name} · {t("footer.managed")} <a href={CENTRAL} className="font-semibold" style={{ color: headC }}>Literasi Bandung</a> · Powered by <a href={API_SITE} target="_blank" rel="noreferrer" className="font-semibold" style={{ color: headC }}>Aliansi Perpustakaan Independen (API)</a></p>
              <p className="flex items-center gap-3">
                {foot === "minimal" && <><Link href="/kiosk" className="hover:underline">{t("home.f.kiosk")}</Link><Link href="/kelola" className="hover:underline">{t("nav.manage")}</Link></>}
                {t("footer.made")}
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
