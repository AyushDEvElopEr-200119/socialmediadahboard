import { redirect } from "next/navigation";
import { devSignInAllowed } from "@/lib/env";
import { readSession } from "@/lib/auth/session";
import { Icon } from "@/components/icons";
import { DevLoginForm } from "./dev-login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await readSession()) redirect("/overview");
  const devMode = devSignInAllowed();

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-coral text-canvas">
            <Icon name="sparkles" size={20} />
          </span>
          <div className="leading-tight">
            <p className="font-display text-xl font-bold">Ops Console</p>
            <p className="text-xs text-ink-3">AI Social Lifestyle</p>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-7">
          <p className="text-xs font-bold uppercase tracking-wider text-coral">Authorised staff only</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm text-ink-2">Every action you take here is recorded in a tamper-evident audit log.</p>

          <button
            disabled
            aria-describedby="sso-note"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-line py-3 text-sm font-semibold text-ink-3"
          >
            <Icon name="key" size={16} /> Company SSO + security key
          </button>
          <p id="sso-note" className="mt-2 text-center text-xs text-ink-3">
            Not configured yet: the identity provider is still to be chosen.
          </p>

          {devMode && (
            <div className="mt-6 rounded-2xl bg-amber-soft p-5 ring-1 ring-amber/25">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber">
                <Icon name="alert" size={13} /> Developer sign-in · {process.env.NODE_ENV === "production" ? "public demo" : "local only"}
              </p>
              <DevLoginForm />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
