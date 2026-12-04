import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

/** Shared building blocks so every console screen matches the app's design language. */

export type Tone = "coral" | "lime" | "lavender" | "teal" | "amber" | "pink" | "sky" | "neutral" | "critical";

const TONE_SOFT: Record<Tone, string> = {
  coral: "bg-coral-soft text-coral",
  lime: "bg-lime-soft text-lime",
  lavender: "bg-lavender-soft text-lavender",
  teal: "bg-teal-soft text-teal",
  amber: "bg-amber-soft text-amber",
  pink: "bg-pink-soft text-pink",
  sky: "bg-sky-soft text-sky",
  neutral: "bg-surface-3 text-ink-2",
  critical: "bg-critical/15 text-critical",
};

const TONE_SOLID: Record<Tone, string> = {
  coral: "bg-coral text-canvas",
  lime: "bg-lime text-canvas",
  lavender: "bg-lavender text-canvas",
  teal: "bg-teal text-canvas",
  amber: "bg-amber text-canvas",
  pink: "bg-pink text-canvas",
  sky: "bg-sky text-canvas",
  neutral: "bg-ink text-canvas",
  critical: "bg-critical text-canvas",
};

export function Card({ children, className = "", tone }: { children: ReactNode; className?: string; tone?: Tone }) {
  const tint = tone && tone !== "neutral" ? `${TONE_SOFT[tone].split(" ")[0]} ring-1 ring-white/5` : "border border-line bg-surface";
  return <section className={`rounded-3xl p-6 ${tint} ${className}`}>{children}</section>;
}

export function CardTitle({ children, action, sub }: { children: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">{children}</h2>
        {sub && <p className="mt-0.5 text-sm text-ink-2">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Pill({ tone = "neutral", solid, icon, children }: { tone?: Tone; solid?: boolean; icon?: IconName; children: ReactNode }) {
  // Short labels never break; long notes (page-header badges) may wrap on narrow screens.
  const long = typeof children === "string" && children.length > 28;
  return (
    <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${long ? "" : "whitespace-nowrap"} ${solid ? TONE_SOLID[tone] : TONE_SOFT[tone]}`}>
      {icon && <Icon name={icon} size={12} strokeWidth={2.5} />}
      {children}
    </span>
  );
}

const AVATAR_TONES: Tone[] = ["coral", "lavender", "teal", "amber", "pink", "sky", "lime"];

export function Avatar({ name, size = "md", tone }: { name: string; size?: "sm" | "md" | "lg"; tone?: Tone }) {
  const initials = name
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const t = tone ?? AVATAR_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  const dim = size === "sm" ? "size-8 text-[11px]" : size === "lg" ? "size-14 text-lg" : "size-10 text-xs";
  return <span className={`grid shrink-0 place-items-center rounded-full font-display font-bold ${dim} ${TONE_SOFT[t]}`}>{initials || "?"}</span>;
}

export function IconTile({ icon, tone, size = "md" }: { icon: IconName; tone: Tone; size?: "md" | "lg" }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl ${size === "lg" ? "size-12" : "size-10"} ${TONE_SOFT[tone]}`}>
      <Icon name={icon} size={size === "lg" ? 20 : 18} />
    </span>
  );
}

export function Kpi({ label, value, hint, icon, tone = "neutral" }: { label: string; value: ReactNode; hint?: ReactNode; icon?: IconName; tone?: Tone }) {
  return (
    <div className="flex items-start gap-4 rounded-3xl border border-line bg-surface p-5">
      {icon && <IconTile icon={icon} tone={tone} />}
      <div className="min-w-0">
        <p className="text-sm text-ink-2">{label}</p>
        <p className="font-display text-3xl font-bold tracking-tight">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-ink-3">{hint}</p>}
      </div>
    </div>
  );
}

export function KpiRow({ children }: { children: ReactNode }) {
  return <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">{children}</section>;
}

/** Link-based filter chips (like the app's "All · Unread · Plans · Dates"). Values are categories, never PII. */
export function FilterChips({ base, param, options, active }: { base: string; param: string; options: { value: string; label: string; count?: number }[]; active?: string }) {
  return (
    <nav aria-label="Filter" className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = (active ?? "") === o.value;
        const href = o.value ? `${base}?${param}=${encodeURIComponent(o.value)}` : base;
        return (
          <Link
            key={o.value || "all"}
            href={href}
            aria-current={on ? "true" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${on ? "bg-ink text-canvas" : "border border-line bg-surface text-ink-2 hover:text-ink"}`}
          >
            {o.label}
            {o.count !== undefined && <span className={on ? "text-canvas/60" : "text-ink-3"}>{o.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Table({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, right }: { children?: ReactNode; right?: boolean }) {
  return <th scope="col" className={`border-b border-line px-3 pb-3 text-[11px] font-semibold uppercase tracking-wider text-ink-3 ${right ? "text-right" : ""}`}>{children}</th>;
}

export function Td({ children, right, mono, muted, className = "" }: { children?: ReactNode; right?: boolean; mono?: boolean; muted?: boolean; className?: string }) {
  return (
    <td className={`border-b border-line/60 px-3 py-3 align-middle ${right ? "text-right" : ""} ${mono ? "font-mono text-xs" : ""} ${muted ? "text-ink-2" : ""} ${className}`}>
      {children}
    </td>
  );
}

/** Horizontal meter (SVG percentage width, no inline styles). */
export function Meter({ value, tone = "coral", label }: { value: number; tone?: "coral" | "lime" | "lavender" | "teal" | "amber" | "pink"; label: string }) {
  const fill = { coral: "#ff5a36", lime: "#d7f24b", lavender: "#a594ff", teal: "#4fd1b5", amber: "#ffb547", pink: "#ff8fa3" }[tone];
  const pct = Math.min(Math.max(value, 0), 1) * 100;
  return (
    <svg width="100%" height={8} role="img" aria-label={`${label}: ${Math.round(pct)}%`}>
      <rect x={0} y={0} width="100%" height={8} rx={4} fill="#282733" />
      <rect x={0} y={0} width={`${Math.max(pct, 1)}%`} height={8} rx={4} fill={fill} />
    </svg>
  );
}

/** Mutating controls shown in the design but wired only when the backend module ships. */
export function ActionButton({ children, tone = "neutral", icon, needs }: { children: ReactNode; tone?: Tone; icon?: IconName; needs: string }) {
  const cls = tone === "neutral" ? "border border-line text-ink-2" : TONE_SOLID[tone];
  return (
    <button type="button" disabled title={`Needs ${needs}`} className={`inline-flex cursor-not-allowed items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold opacity-70 ${cls}`}>
      {icon && <Icon name={icon} size={13} />}
      {children}
      <span className="sr-only"> (not available yet: needs {needs})</span>
    </button>
  );
}

export function PreviewNote({ needs }: { needs: string }) {
  return (
    <p className="flex items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-2.5 text-xs text-ink-3">
      <Icon name="alert" size={13} className="text-amber" />
      Design preview on mock data. Actions turn on when the backend ships <span className="font-mono text-ink-2">{needs}</span>.
    </p>
  );
}

export function EmptyRow({ cols, children }: { cols: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="px-3 py-10 text-center text-sm text-ink-3">{children}</td>
    </tr>
  );
}

export function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">{children}</div>;
}

const SEVERITY: Record<"critical" | "high" | "medium" | "low", { tone: Tone; icon: IconName }> = {
  critical: { tone: "critical", icon: "alert" },
  high: { tone: "coral", icon: "alert" },
  medium: { tone: "amber", icon: "clock" },
  low: { tone: "neutral", icon: "clock" },
};

/** Severity is icon + word + colour, never colour alone. */
export function SeverityPill({ severity }: { severity: "critical" | "high" | "medium" | "low" }) {
  const s = SEVERITY[severity];
  return (
    <Pill tone={s.tone} icon={s.icon}>
      {severity[0]!.toUpperCase() + severity.slice(1)}
    </Pill>
  );
}

/** SLA state from elapsed vs allowed time: on track (<75%), at risk, breached. */
export function slaState(elapsed: number, allowed: number): "good" | "warning" | "critical" {
  const r = elapsed / allowed;
  return r >= 1 ? "critical" : r >= 0.75 ? "warning" : "good";
}
