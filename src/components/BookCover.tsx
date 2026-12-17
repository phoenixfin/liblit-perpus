import { Icon } from "./Icon";
import { asset } from "@/lib/asset";

// Sampul buku. Bila tak ada gambar, dibuat sampul tipografis dari judul: warna dipilih deterministik
// (hash judul) lalu dicampur dengan warna primer perpus agar tetap selaras dengan tema.
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const HUES = [16, 28, 42, 96, 150, 172, 196, 214, 248, 276, 330, 352];

export function BookCover({ title, authors, coverUrl, size = "md", className = "", resolved = false }: {
  title: string; authors?: string | null; coverUrl?: string | null; size?: "sm" | "md" | "lg" | "fluid"; className?: string;
  /** true = coverUrl sudah berupa URL final (mis. dari server ke komponen klien) — jangan diberi awalan basePath lagi */
  resolved?: boolean;
}) {
  const w = size === "sm" ? "w-14" : size === "lg" ? "w-44 sm:w-52" : size === "fluid" ? "w-full" : "w-32 sm:w-36";
  const base = `book-cover relative block aspect-[2/3] shrink-0 overflow-hidden rounded-[5px] ${w} ${className}`;
  if (coverUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={resolved ? coverUrl : asset(coverUrl)} alt={title} loading="lazy" decoding="async" className={`${base} object-cover bg-black/5`} />
    );
  }
  const h = hash(title);
  const hue = HUES[h % HUES.length];
  const hue2 = (hue + 24 + (h >> 8) % 20) % 360;
  const bg = `linear-gradient(155deg, color-mix(in srgb, hsl(${hue} 46% 34%) 78%, var(--primary-dark)), color-mix(in srgb, hsl(${hue2} 52% 22%) 82%, var(--primary-dark)))`;
  const small = size === "sm";
  return (
    <span className={base} style={{ background: bg }} aria-label={title} role="img">
      <span className="absolute inset-y-0 left-0 w-[7%] bg-black/20" />
      <span className="absolute inset-x-[14%] top-[10%] h-px bg-white/35" />
      <span className="absolute inset-0 flex flex-col justify-between p-[12%] pl-[17%] text-white">
        <span className={`display line-clamp-5 font-semibold leading-[1.15] ${small ? "text-[8px]" : size === "lg" ? "text-xl" : "text-[13px]"}`}>{title}</span>
        {!small && (
          <span className="flex items-end justify-between gap-1">
            <span className="line-clamp-2 text-[9px] uppercase tracking-wider text-white/75">{authors?.split(/[;,]/)[0]}</span>
            <Icon name="book" size={size === "lg" ? 20 : 13} className="shrink-0 text-white/60" />
          </span>
        )}
      </span>
    </span>
  );
}
