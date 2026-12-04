/** 12-point trend: de-emphasised line, current period marked in the accent. Pure SVG (no inline styles, CSP-safe). */
export function Sparkline({ points, label }: { points: number[]; label: string }) {
  const w = 112;
  const h = 36;
  const pad = 5;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((p, i) => [pad + (i * (w - pad * 2)) / (points.length - 1), h - pad - ((p - min) / span) * (h - pad * 2)] as const);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lx, ly] = xy.at(-1)!;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="shrink-0">
      <path d={d} fill="none" stroke="#6e6c7a" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={4.5} fill="#ff5a36" stroke="#15141b" strokeWidth={2} />
    </svg>
  );
}
