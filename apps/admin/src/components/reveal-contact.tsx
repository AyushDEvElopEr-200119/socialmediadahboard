"use client";

import { useActionState } from "react";
import { revealContact, type RevealState } from "@/lib/pii/actions";
import { Icon } from "./icons";

/** Masked by default; "Reveal" posts the id, needs an elevation, and is audited. Nothing is cached client-side. */
export function RevealContact({ userId, masked, canReveal }: { userId: string; masked: string; canReveal: boolean }) {
  const [state, action, pending] = useActionState<RevealState, FormData>(revealContact, undefined);
  if (!canReveal) return <span className="whitespace-nowrap font-mono text-xs text-ink-2">{masked}</span>;
  if (state?.contact) {
    return (
      <span className="flex flex-col whitespace-nowrap font-mono text-xs">
        <span>{state.contact.phone}</span>
        <span className="text-ink-3">{state.contact.email}</span>
      </span>
    );
  }
  return (
    <form action={action} className="flex flex-col items-start gap-1">
      <input type="hidden" name="userId" value={userId} />
      <span className="flex items-center gap-2">
        <span className="whitespace-nowrap font-mono text-xs text-ink-2">{masked}</span>
        <button type="submit" disabled={pending} className="inline-flex items-center gap-1 rounded-full border border-lavender/40 px-2 py-0.5 text-[11px] font-bold text-lavender hover:bg-lavender-soft disabled:opacity-50">
          <Icon name="key" size={11} />
          {pending ? "…" : "Reveal"}
        </button>
      </span>
      {state?.error && (
        <span role="alert" className="text-[11px] text-critical">
          {state.error}
        </span>
      )}
    </form>
  );
}
