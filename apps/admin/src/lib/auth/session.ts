import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { hasPermission, ELEVATED, type Permission } from "./roles";
import { signSession, verifySession, isElevated, SESSION_TTL_SECONDS, type AdminSession } from "./token";

export const SESSION_COOKIE = "admin_session";

export async function readSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySession(token, env().ADMIN_SESSION_SECRET, env().AUTH_MODE);
}

export async function writeSession(session: AdminSession): Promise<void> {
  const token = await signSession(session, env().ADMIN_SESSION_SECRET);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** For pages and actions: a signed-in admin, or a redirect to /login. */
export async function requireSession(): Promise<AdminSession> {
  const session = await readSession();
  if (!session) redirect("/login");
  return session;
}

export type AccessResult =
  | { ok: true; session: AdminSession }
  | { ok: false; reason: "forbidden" | "elevation_required"; session: AdminSession };

/** Checks the role, and for sensitive permissions also an active elevation. */
export async function checkPermission(permission: Permission): Promise<AccessResult> {
  const session = await requireSession();
  if (!hasPermission(session.role, permission)) return { ok: false, reason: "forbidden", session };
  if (ELEVATED.has(permission) && !isElevated(session)) return { ok: false, reason: "elevation_required", session };
  return { ok: true, session };
}
