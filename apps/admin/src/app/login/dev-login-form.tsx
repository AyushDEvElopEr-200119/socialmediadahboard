"use client";

import { useActionState } from "react";
import { devLogin } from "@/lib/auth/actions";
import { ROLES, ROLE_LABELS } from "@/lib/auth/roles";

export function DevLoginForm() {
  const [state, action, pending] = useActionState(devLogin, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-2 text-sm font-medium">
        Sign in as role
        <select name="role" defaultValue="super_admin" className="rounded-full border border-line bg-canvas px-4 py-2.5 text-sm">
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-critical">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="rounded-full bg-coral py-3 text-sm font-bold text-canvas hover:bg-coral/90 disabled:opacity-60">
        {pending ? "Signing in…" : "Continue"}
      </button>
    </form>
  );
}
