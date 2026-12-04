"use server";

import { randomUUID, createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { env } from "@/lib/env";
import { recordAdminAction } from "@/lib/audit/record";
import { dataSource } from "@/lib/data/source";
import { describeError } from "@/lib/api/problem";
import { ROLES, ROLE_LABELS, hasPermission } from "./roles";
import { clearSession, readSession, requireSession, writeSession, checkPermission } from "./session";
import { MAX_ELEVATION_MINUTES } from "./token";

export type ActionState = { error?: string; requestId?: string | null } | undefined;

const devLoginSchema = z.object({ role: z.enum(ROLES) });

/** Local development only: pick a role instead of SSO. Refused unless AUTH_MODE=dev outside production. */
export async function devLogin(_: ActionState, form: FormData): Promise<ActionState> {
  const e = env();
  if (e.AUTH_MODE !== "dev" || e.NODE_ENV === "production") return { error: "Developer sign-in is disabled." };
  const parsed = devLoginSchema.safeParse({ role: form.get("role") });
  if (!parsed.success) return { error: "Choose a role." };

  const role = parsed.data.role;
  // Stable synthetic admin id per role, so the audit log groups a dev's actions.
  const adminId = `dev-${createHash("sha256").update(role).digest("hex").slice(0, 12)}`;
  const session = { adminId, name: `Dev ${ROLE_LABELS[role]}`, role, sessionId: randomUUID(), authMode: "dev" as const };
  try {
    await recordAdminAction(session, "admin.login", { reason: "developer sign-in" });
  } catch (error) {
    return problemState(error);
  }
  await writeSession(session);
  redirect("/overview");
}

export async function logout(): Promise<void> {
  const session = await readSession();
  if (session) {
    try {
      await recordAdminAction(session, "admin.logout");
    } catch {
      // Signing out must always work; the session cookie is cleared regardless.
    }
  }
  await clearSession();
  redirect("/login");
}

const elevationSchema = z.object({
  reason: z.string().trim().min(10, "Give a reason of at least 10 characters.").max(300),
  minutes: z.coerce.number().int().min(5).max(MAX_ELEVATION_MINUTES),
});

export async function requestElevation(_: ActionState, form: FormData): Promise<ActionState> {
  const session = await requireSession();
  if (!hasPermission(session.role, "elevation.request")) return { error: "Your role cannot request elevated access." };
  const parsed = elevationSchema.safeParse({ reason: form.get("reason"), minutes: form.get("minutes") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const until = Date.now() + parsed.data.minutes * 60_000;
  try {
    await recordAdminAction(session, "admin.elevation_granted", {
      reason: `${parsed.data.reason} (${parsed.data.minutes} min)`,
    });
  } catch (error) {
    return problemState(error);
  }
  await writeSession({ ...session, elevation: { reason: parsed.data.reason, until } });
  revalidatePath("/", "layout");
  return {};
}

export async function endElevation(): Promise<void> {
  const session = await requireSession();
  if (!session.elevation) return;
  await recordAdminAction(session, "admin.elevation_ended");
  await writeSession({ ...session, elevation: undefined });
  revalidatePath("/", "layout");
}

export async function verifyAuditChainAction(): Promise<ActionState> {
  const access = await checkPermission("audit.verify");
  if (!access.ok) return { error: access.reason === "forbidden" ? "Your role cannot run chain verification." : "Elevate access first." };
  try {
    const status = await dataSource().verifyAuditChain();
    await recordAdminAction(access.session, "audit.chain_verified", {
      reason: status.ok ? `ok, ${status.checked} entries` : `BROKEN at seq ${status.brokenAtSeq}`,
    });
  } catch (error) {
    return problemState(error);
  }
  revalidatePath("/audit");
  return {};
}

function problemState(error: unknown): ActionState {
  const { message, requestId } = describeError(error);
  return { error: message, requestId };
}
