import { getConfig } from "@/lib/hub";
import { cleanDesign } from "@/lib/design";

// Kepala halaman bersama (usul, tamu, akun, katalog, halaman buatan): mengikuti gaya hero pilihan perpus.
export async function PageHero({ eyebrow, title, desc }: { eyebrow?: string; title: string; desc?: string }) {
  const cfg = await getConfig().catch(() => null);
  const layout = cfg ? cleanDesign(cfg.theme).heroLayout : "split";
  const plain = layout === "plain";
  const left = layout === "split" || layout === "compact";
  return (
    <section className={plain ? "hero-plain" : "hero"}>
      <div className={`mx-auto px-4 ${layout === "compact" ? "py-8 sm:py-10" : "py-12 sm:py-16"} ${left ? "max-w-6xl" : "max-w-3xl text-center"}`}>
        {eyebrow && <p className={`eyebrow ${plain ? "" : "!text-white/70"}`}>{eyebrow}</p>}
        <h1 className={`display mt-1 font-bold ${layout === "compact" ? "text-3xl sm:text-4xl" : "text-3xl sm:text-5xl"}`}>{title}</h1>
        {desc && <p className={`mt-3 max-w-xl sm:text-lg ${left ? "" : "mx-auto"} ${plain ? "" : "text-white/80"}`} style={plain ? { color: "var(--muted)" } : undefined}>{desc}</p>}
      </div>
    </section>
  );
}
