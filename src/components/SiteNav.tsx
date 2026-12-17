"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

export type NavItem = { href: string; label: string };

// Navigasi situs publik: tautan aktif ditandai, di layar kecil menjadi menu lipat tanpa JS tambahan.
export function SiteNav({ items, manageLabel, onDark = false, center = false, mobileOnly = false, desktopOnly = false }: { items: NavItem[]; manageLabel: string; onDark?: boolean; center?: boolean; mobileOnly?: boolean; desktopOnly?: boolean }) {
  const path = usePathname() || "/";
  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  const ext = (h: string) => /^https?:\/\//i.test(h);
  const link = (i: NavItem, mobile = false) => (
    <Link key={i.href} href={i.href} {...(ext(i.href) ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      className={mobile ? "block rounded-lg px-3 py-2.5 text-[15px] font-medium" : "relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors"}
      style={active(i.href)
        ? (onDark && !mobile ? { background: "rgba(255,255,255,.18)", color: "#fff" } : { background: "color-mix(in srgb, var(--primary) 12%, transparent)", color: "var(--primary)" })
        : { color: onDark && !mobile ? "rgba(255,255,255,.88)" : "var(--ink)" }}
      aria-current={active(i.href) ? "page" : undefined}>
      {i.label}
    </Link>
  );
  const manageStyle = onDark ? { background: "#fff", color: "var(--primary-dark)" } : { background: "var(--primary)", color: "#fff" };
  const desktop = (
    <nav className={`${center ? "" : "ml-auto"} hidden items-center gap-0.5 lg:flex`} aria-label="Utama">
      {items.map((i) => link(i))}
      <Link href="/kelola" className="ml-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors" style={manageStyle}>{manageLabel}</Link>
    </nav>
  );
  if (desktopOnly) return desktop;
  return (
    <>
      {!mobileOnly && desktop}
      <details className={`group relative ${mobileOnly ? "" : "ml-auto"} lg:hidden`}>
        <summary className="flex cursor-pointer list-none items-center rounded-full border p-2.5" style={{ borderColor: onDark ? "rgba(255,255,255,.4)" : "var(--line)", color: onDark ? "#fff" : undefined }} aria-label="Menu">
          <Icon name="menu" />
        </summary>
        <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border p-2" style={{ background: "var(--surface)", borderColor: "var(--line)", boxShadow: "var(--shadow-md)" }}>
          {items.map((i) => link(i, true))}
          <Link href="/kelola" className="mt-1 block rounded-lg px-3 py-2.5 text-center text-[15px] font-semibold text-white" style={{ background: "var(--primary)" }}>{manageLabel}</Link>
        </div>
      </details>
    </>
  );
}
