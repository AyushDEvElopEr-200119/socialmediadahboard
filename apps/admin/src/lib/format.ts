const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const COMPACT = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const INTEGER = new Intl.NumberFormat("en-IN");

/** Money is integer paise end to end (datasheet §4); this is the only place it becomes rupees. */
export function formatPaise(paise: number | bigint): string {
  const value = typeof paise === "bigint" ? Number(paise) : paise;
  if (!Number.isInteger(value)) throw new Error("Money must be integer paise");
  return INR.format(value / 100);
}

export function formatCompact(n: number): string {
  return Math.abs(n) < 10_000 ? INTEGER.format(n) : COMPACT.format(n);
}

export function formatPercent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(s < 10 ? 1 : 0)} s`;
  const m = s / 60;
  if (m < 60) return `${Math.round(m)} min`;
  const h = m / 60;
  if (h < 48) return `${h.toFixed(1)} h`;
  return `${(h / 24).toFixed(1)} d`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/** Signed change vs the previous period, e.g. "+4.2%". */
export function formatDelta(current: number, previous: number): string {
  if (previous === 0) return "n/a";
  const pct = ((current - previous) / previous) * 100;
  return `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`;
}

/** Large money amounts for summaries, e.g. 35420600_00 paise -> "₹3.5Cr". Detail views use formatPaise. */
export function formatPaiseCompact(paise: number): string {
  if (!Number.isInteger(paise)) throw new Error("Money must be integer paise");
  return `₹${COMPACT.format(paise / 100)}`;
}

/** Minutes ago -> "4 min ago", "3 h ago", "2 d ago". */
export function formatAgo(minutes: number): string {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${Math.round(minutes)} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.round(minutes / 1440)} d ago`;
}
