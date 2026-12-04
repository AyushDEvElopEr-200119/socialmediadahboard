import { Icon, type IconName } from "./icons";

type Status = "good" | "warning" | "critical";

const STYLES: Record<Status, { icon: IconName; label: string; cls: string }> = {
  good: { icon: "check", label: "Healthy", cls: "bg-teal-soft text-good" },
  warning: { icon: "clock", label: "At risk", cls: "bg-amber-soft text-warning" },
  critical: { icon: "x", label: "Breached", cls: "bg-critical/15 text-critical" },
};

/** Status is never colour alone: icon + label + colour. */
export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  const s = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>
      <Icon name={s.icon} size={12} strokeWidth={3} />
      {label ?? s.label}
    </span>
  );
}
