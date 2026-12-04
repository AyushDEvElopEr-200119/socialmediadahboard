import { logout } from "@/lib/auth/actions";
import { ROLE_LABELS, hasPermission } from "@/lib/auth/roles";
import { isElevated, type AdminSession } from "@/lib/auth/token";
import { ElevationControl } from "./elevation-control";
import { Icon } from "./icons";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function Topbar({ session, dataMode }: { session: AdminSession; dataMode: "mock" | "live" }) {
  const elevation = isElevated(session) ? session.elevation : undefined;
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-line bg-canvas/90 px-8 backdrop-blur">
      <div className="flex items-center gap-3">
        {dataMode === "mock" ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-xs font-medium text-amber">
            <Icon name="alert" size={13} /> Mock data: synthetic, not production
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 text-xs font-medium text-teal">
            <Icon name="check" size={13} /> Live backend
          </span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <ElevationControl elevation={elevation} canRequest={hasPermission(session.role, "elevation.request")} />
        <div className="flex items-center gap-3 rounded-full border border-line bg-surface py-1 pl-1 pr-4">
          <span className="grid size-8 place-items-center rounded-full bg-lime font-display text-xs font-bold text-canvas">{initials(session.name)}</span>
          <div className="leading-tight">
            <p className="text-sm font-medium">{session.name}</p>
            <p className="text-[11px] text-ink-3">{ROLE_LABELS[session.role]}</p>
          </div>
        </div>
        <form action={logout}>
          <button aria-label="Sign out" title="Sign out" className="grid size-10 place-items-center rounded-full border border-line bg-surface text-ink-2 hover:text-ink">
            <Icon name="logout" size={16} />
          </button>
        </form>
      </div>
    </header>
  );
}
