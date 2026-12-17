"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavGroup = { title: string; items: { href: string; label: string }[] };

// Navigasi panel Kelola: di layar lebar berupa sidebar berkelompok, di layar kecil menjadi baris geser.
export function KelolaNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname() || "";
  const active = (href: string) => (href === "/kelola" ? path === "/kelola" : path === href || path.startsWith(href + "/"));
  const style = (on: boolean) => (on ? { background: "color-mix(in srgb, var(--primary) 12%, transparent)", color: "var(--primary)" } : undefined);
  return (
    <>
      <nav className="-mx-4 flex gap-1 overflow-x-auto border-b px-4 pb-px text-sm font-medium lg:hidden" style={{ borderColor: "var(--line)" }} aria-label="Kelola">
        {groups.flatMap((g) => g.items).map((i) => (
          <Link key={i.href} href={i.href} className="whitespace-nowrap rounded-t-lg px-3.5 py-2" style={style(active(i.href))} aria-current={active(i.href) ? "page" : undefined}>{i.label}</Link>
        ))}
      </nav>
      <nav className="hidden w-52 shrink-0 lg:block" aria-label="Kelola">
        <div className="sticky top-20 space-y-5">
          {groups.map((g) => (
            <div key={g.title}>
              {g.title && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--muted)" }}>{g.title}</p>}
              <ul className="space-y-0.5">
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} className="block rounded-lg px-3 py-1.5 text-sm font-medium transition-colors hover:bg-black/5" style={style(active(i.href))} aria-current={active(i.href) ? "page" : undefined}>{i.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
    </>
  );
}
