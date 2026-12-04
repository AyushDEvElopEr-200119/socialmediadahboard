import { formatDelta } from "@/lib/format";
import type { Metric } from "@/lib/data/types";
import { Sparkline } from "./sparkline";

type Props = { label: string; metric: Metric; format: (n: number) => string; period: string };

export function StatTile({ label, metric, format, period }: Props) {
  const up = metric.value >= metric.previous;
  const good = up === metric.higherIsBetter;
  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5">
      <p className="text-sm text-ink-2">{label}</p>
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-3xl font-bold tracking-tight">{format(metric.value)}</p>
        <Sparkline points={metric.trend} label={`${label} trend, last 12 periods`} />
      </div>
      <p className="flex items-center gap-2 text-xs text-ink-3">
        <span className={`rounded-full px-2 py-0.5 font-semibold ${good ? "bg-teal-soft text-good" : "bg-critical/15 text-critical"}`}>
          <span aria-hidden>{up ? "↑" : "↓"}</span> {formatDelta(metric.value, metric.previous)}
        </span>
        vs previous {period}
        <span className="sr-only">{good ? " (improving)" : " (worsening)"}</span>
      </p>
    </div>
  );
}
