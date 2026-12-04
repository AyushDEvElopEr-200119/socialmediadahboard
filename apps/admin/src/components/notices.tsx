import type { ReactNode } from "react";
import { Icon } from "./icons";

export function NoAccess({ title = "You don't have access to this page" }: { title?: string }) {
  return (
    <div className="mx-auto mt-16 flex max-w-md flex-col items-center rounded-3xl border border-line bg-surface p-8 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-coral-soft text-coral">
        <Icon name="lock" size={24} />
      </span>
      <h1 className="mt-4 font-display text-xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-ink-2">Your role doesn&apos;t include this screen. Ask a super admin if you need it.</p>
    </div>
  );
}

export function ErrorNotice({ message, requestId, children }: { message: string; requestId?: string | null; children?: ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-3xl border border-critical/40 bg-critical/10 p-5 text-sm">
      <Icon name="alert" size={18} className="mt-0.5 shrink-0 text-critical" />
      <div>
        <p className="font-semibold text-critical">{message}</p>
        {children && <div className="mt-1 text-ink-2">{children}</div>}
        {requestId && <p className="mt-1 text-xs text-ink-3">Request id {requestId}</p>}
      </div>
    </div>
  );
}
