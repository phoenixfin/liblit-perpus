// Grafik SVG sederhana untuk laporan: kolom pertama = label, kolom angka = seri.
// Tanpa pustaka grafik (ringan, ikut warna tema, bisa dicetak).
type Grid = { columns: string[]; rows: (string | number)[][] };

const nf = (n: number) => n.toLocaleString("id-ID");
const SERIES = ["var(--primary)", "var(--accent)", "color-mix(in srgb, var(--ink) 45%, transparent)"];

export function ReportChart({ grid, empty }: { grid: Grid; empty: string }) {
  const numCols = grid.columns.map((_, i) => i).filter((i) => i > 0 && grid.rows.length > 0 && grid.rows.every((r) => typeof r[i] === "number"));
  if (grid.rows.length === 0 || numCols.length === 0) return <p className="text-sm" style={{ color: "var(--muted)" }}>{empty}</p>;
  const series = numCols.slice(0, 3);
  const vertical = grid.rows.length <= 31 && /^\d{4}-\d{2}(-\d{2})?$/.test(String(grid.rows[0][0]));
  const legend = (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {series.map((c, k) => <li key={c} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES[k] }} />{grid.columns[c]}</li>)}
    </ul>
  );

  if (vertical) {
    const W = 640, H = 220, padL = 38, padB = 26, padT = 8;
    const max = Math.max(1, ...grid.rows.flatMap((r) => series.map((c) => r[c] as number)));
    const step = (W - padL) / grid.rows.length;
    const bw = Math.min(26, (step - 6) / series.length);
    const y = (v: number) => padT + (H - padT - padB) * (1 - v / max);
    const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));
    const every = Math.ceil(grid.rows.length / 12);
    return (
      <figure>
        {legend}
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={grid.columns.join(", ")}>
          {ticks.map((tk) => <g key={tk}><line x1={padL} x2={W} y1={y(tk)} y2={y(tk)} stroke="currentColor" opacity=".12" /><text x={padL - 6} y={y(tk) + 4} fontSize="10" textAnchor="end" fill="currentColor" opacity=".6">{nf(tk)}</text></g>)}
          {grid.rows.map((r, i) => {
            const x0 = padL + i * step + (step - bw * series.length) / 2;
            return (
              <g key={i}>
                {series.map((c, k) => { const v = r[c] as number; return <rect key={c} x={x0 + k * bw} y={y(v)} width={bw - 1} height={Math.max(0, H - padB - y(v))} rx="2" fill={SERIES[k]}><title>{`${r[0]} — ${grid.columns[c]}: ${nf(v)}`}</title></rect>; })}
                {i % every === 0 && <text x={padL + i * step + step / 2} y={H - 8} fontSize="10" textAnchor="middle" fill="currentColor" opacity=".65">{String(r[0]).slice(String(r[0]).length > 7 ? 5 : 2)}</text>}
              </g>
            );
          })}
        </svg>
      </figure>
    );
  }

  const c = series[0];
  const rows = grid.rows.slice(0, 14);
  const max = Math.max(1, ...rows.map((r) => r[c] as number));
  return (
    <figure>
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={i} className="text-sm">
            <div className="flex justify-between gap-3"><span className="truncate">{String(r[0])}</span><span className="font-medium">{nf(r[c] as number)}</span></div>
            <div className="mt-0.5 h-2 rounded-full" style={{ background: "var(--line)" }}><div className="h-2 rounded-full" style={{ width: `${((r[c] as number) / max) * 100}%`, background: "var(--primary)" }} /></div>
          </li>
        ))}
      </ul>
      {grid.rows.length > rows.length && <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>…{grid.rows.length - rows.length}</p>}
    </figure>
  );
}
