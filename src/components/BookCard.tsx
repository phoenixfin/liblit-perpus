import Link from "next/link";
import { BookCover } from "./BookCover";
import type { HomeCard } from "@/lib/hub";

// Kartu buku untuk baris geser & grid: sampul besar, judul, penulis, lencana ketersediaan.
export function BookCard({ b, availLabel, outLabel, rank, extra, width = "w-36 sm:w-40" }: {
  b: HomeCard; availLabel: string; outLabel: string; rank?: number; extra?: string; width?: string;
}) {
  const ok = b.available > 0;
  return (
    <Link href={`/buku/${b.id}`} className={`group block shrink-0 ${width}`}>
      <div className="relative lift rounded-md">
        <BookCover title={b.title} authors={b.authors} coverUrl={b.coverUrl} size="fluid" />
        {rank != null && (
          <span className="display absolute -left-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white shadow-md" style={{ background: "var(--accent)" }}>{rank}</span>
        )}
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow"
          style={ok ? { background: "#fff", color: "var(--success)" } : { background: "rgba(0,0,0,.65)", color: "#fff" }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: ok ? "var(--success)" : "#bbb" }} />
          {ok ? availLabel : outLabel}
        </span>
      </div>
      <p className="display mt-3 line-clamp-2 text-[15px] font-semibold leading-snug group-hover:underline">{b.title}</p>
      <p className="mt-0.5 line-clamp-1 text-xs" style={{ color: "var(--muted)" }}>{extra ?? (b.authors || "—")}</p>
    </Link>
  );
}
