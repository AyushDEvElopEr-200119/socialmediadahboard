import { formatCompact, formatPercent } from "@/lib/format";

/** Single-series funnel: one hue, direct labels, step conversion, hover title and a table view. */
export function Funnel({ stages }: { stages: { stage: string; count: number }[] }) {
  const max = stages[0]?.count || 1;
  return (
    <div className="flex flex-col gap-3">
      <table className="sr-only">
        <caption>Experience funnel</caption>
        <thead>
          <tr><th>Stage</th><th>Count</th></tr>
        </thead>
        <tbody>
          {stages.map((s) => (
            <tr key={s.stage}><td>{s.stage}</td><td>{s.count}</td></tr>
          ))}
        </tbody>
      </table>
      {stages.map((s, i) => {
        const pct = Math.max((s.count / max) * 100, 1.5);
        const prev = stages[i - 1];
        return (
          <div key={s.stage} className="grid grid-cols-[9rem_1fr_6.5rem] items-center gap-4" aria-hidden>
            <p className="text-sm text-ink-2">{s.stage}</p>
            <svg width="100%" height={22}>
              <title>{`${s.stage}: ${s.count.toLocaleString("en-IN")}`}</title>
              <rect x={0} y={0} width="100%" height={22} rx={11} fill="#1e1d26" />
              <rect x={0} y={0} width={`${pct}%`} height={22} rx={11} fill="#f2522f" className="hover:fill-coral" />
            </svg>
            <p className="tabular text-right text-sm font-semibold">
              {formatCompact(s.count)}
              {prev && <span className="ml-2 text-xs font-normal text-ink-3">{formatPercent(s.count / prev.count, 0)}</span>}
            </p>
          </div>
        );
      })}
    </div>
  );
}
