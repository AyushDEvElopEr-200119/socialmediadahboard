"use client";

import { useActionState } from "react";
import { verifyAuditChainAction } from "@/lib/auth/actions";

export function VerifyChainButton({ disabledReason }: { disabledReason?: string }) {
  const [state, action, pending] = useActionState(verifyAuditChainAction, undefined);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <button
        disabled={pending || !!disabledReason}
        title={disabledReason}
        className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-canvas hover:bg-ink/90 disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-ink-3"
      >
        {pending ? "Verifying…" : "Verify chain now"}
      </button>
      {disabledReason && <p className="text-xs text-ink-3">{disabledReason}</p>}
      {state?.error && (
        <p role="alert" className="text-xs text-critical">
          {state.error}
        </p>
      )}
    </form>
  );
}
