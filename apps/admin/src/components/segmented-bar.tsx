import { formatCompact, formatPercent } from "@/lib/format";

export type Segment = { key: string; label: string; value: number; fill: string; swatch: string };

/**
 * Tall segmented bar (one whole split into parts): 28px, 4px corners, 2px surface gap,
 * share printed inside when it fits, legend in block order, hover title, and a table view.
 */
/** sharesOnly: values are relative weights (not counts), so only percentages are printed. */
export function SegmentedBar({ segments, caption, sharesOnly }: { segments: Segment[]; caption: string; sharesOnly?: boolean }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const H = 28;
  const visible = segments.filter((s) => s.value > 0);
  const parts = visible.map((s, i) => {
    const share = s.value / total;
    const x = (visible.slice(0, i).reduce((a, p) => a + p.value, 0) / total) * 100; // percent offset
    return { ...s, x, w: share * 100, share };
  });

  return (
    <figure className="flex flex-col gap-3">
      <svg width="100%" height={H} role="img" aria-label={`${caption}: ${parts.map((p) => `${p.label} ${formatPercent(p.share, 0)}`).join(", ")}`}>
        {parts.map((p) => (
          <g key={p.key}>
            <title>{sharesOnly ? `${p.label}: ${formatPercent(p.share, 1)}` : `${p.label}: ${p.value.toLocaleString("en-IN")} (${formatPercent(p.share, 1)})`}</title>
            {/* 2px surface-coloured stroke on the right edge acts as the gap between blocks */}
            <rect x={`${p.x}%`} y={0} width={`${p.w}%`} height={H} rx={4} fill={p.fill} stroke="#15141b" strokeWidth={2} />
            {p.w > 8 && (
              <text x={`${p.x}%`} dx={9} y={H / 2 + 4.5} fontSize={13} fontWeight={700} fill="#0b0a0f">
                {formatPercent(p.share, 0)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2">
        {parts.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${p.swatch}`} aria-hidden />
            {p.label}
          </span>
        ))}
      </figcaption>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr><th>Part</th>{!sharesOnly && <th>Value</th>}<th>Share</th></tr>
        </thead>
        <tbody>
          {parts.map((p) => (
            <tr key={p.key}><td>{p.label}</td>{!sharesOnly && <td>{formatCompact(p.value)}</td>}<td>{formatPercent(p.share, 1)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
