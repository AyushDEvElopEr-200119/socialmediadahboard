import { hasPermission, type Role } from "@/lib/auth/roles";
import { NAV } from "@/lib/nav";
import { env } from "@/lib/env";
import { Icon } from "./icons";
import { NavLink } from "./nav-link";

export function Sidebar({ role }: { role: Role }) {
  // Module screens run on mock data; in live mode they wait for their /v1/admin route.
  const badge = env().DATA_MODE === "mock" ? "mock" : "no API";
  return (
    <nav aria-label="Console" className="sticky top-0 flex h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-canvas px-4 py-6">
      <div className="flex items-center gap-3 px-2">
        <span className="grid size-9 place-items-center rounded-xl bg-coral text-canvas">
          <Icon name="sparkles" size={18} />
        </span>
        <div className="leading-tight">
          <p className="font-display text-lg font-bold tracking-tight">Ops Console</p>
          <p className="text-xs text-ink-3">AI Social Lifestyle</p>
        </div>
      </div>
      {NAV.map(({ group, items }) => {
        const visible = items.filter((i) => hasPermission(role, i.permission));
        if (visible.length === 0) return null;
        return (
          <div key={group} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">{group}</p>
            {visible.map((i) => (
              <NavLink key={i.slug} href={`/${i.slug}`} label={i.label} icon={i.icon} soon={i.phase === "P0" ? undefined : badge} />
            ))}
          </div>
        );
      })}
    </nav>
  );
}
