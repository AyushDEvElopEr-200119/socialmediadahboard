import Link from "next/link";
import type { AttentionItem } from "@/lib/data/types";
import { formatDuration } from "@/lib/format";
import { Icon, type IconName } from "./icons";

const KIND: Record<AttentionItem["kind"], { icon: IconName; cls: string }> = {
  moderation: { icon: "flag", cls: "bg-coral-soft text-coral" },
  booking: { icon: "ticket", cls: "bg-amber-soft text-amber" },
  dates: { icon: "heart", cls: "bg-pink-soft text-pink" },
  goodwill: { icon: "leaf", cls: "bg-lime-soft text-lime" },
  privacy: { icon: "lock", cls: "bg-sky-soft text-sky" },
  ai: { icon: "sparkles", cls: "bg-lavender-soft text-lavender" },
};

/** Work queues that need a human, ordered by how close they are to (or past) their SLA. */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  const sorted = [...items].sort((a, b) => b.oldestMinutes / b.slaMinutes - a.oldestMinutes / a.slaMinutes);
  return (
    <ul className="flex flex-col">
      {sorted.map((item) => {
        const k = KIND[item.kind];
        const breached = item.oldestMinutes > item.slaMinutes;
        return (
          <li key={item.title}>
            <Link href={item.href} className="group flex items-center gap-4 rounded-2xl px-3 py-3 hover:bg-surface-2">
              <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${k.cls}`}>
                <Icon name={k.icon} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{item.title}</span>
                <span className="block truncate text-sm text-ink-2">{item.detail}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold ${breached ? "text-critical" : "text-ink-3"}`}>
                  <Icon name={breached ? "alert" : "clock"} size={12} />
                  {breached && <span className="sr-only">Past SLA, oldest waiting</span>}
                  {formatDuration(item.oldestMinutes * 60_000)}
                </span>
                <span className={`grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-xs font-bold ${breached ? "bg-coral text-canvas" : "bg-surface-3 text-ink"}`}>
                  {item.count}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
