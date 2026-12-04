"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

export function NavLink({ href, label, icon, soon }: { href: string; label: string; icon: IconName; soon?: string }) {
  const active = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
        active ? "bg-coral-soft font-medium text-coral" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
      }`}
    >
      <Icon name={icon} size={17} className={active ? "text-coral" : "text-ink-3 group-hover:text-ink-2"} />
      <span className="flex-1 truncate">{label}</span>
      {soon && <span className="rounded-full bg-surface-2 px-1.5 py-px text-[10px] font-medium text-ink-3">{soon}</span>}
    </Link>
  );
}
