import { SignJWT, jwtVerify } from "jose";
import { isRole, type Role } from "./roles";

/** What the admin session cookie carries. No PII: an opaque admin id, display name and role only. */
export type AdminSession = {
  adminId: string;
  name: string;
  role: Role;
  sessionId: string;
  /** How the session was minted. A "dev" session is rejected unless the console runs in dev auth mode. */
  authMode: "dev" | "oidc";
  /** Just-in-time elevation: active until `until` (epoch ms). */
  elevation?: { reason: string; until: number };
};

export const SESSION_TTL_SECONDS = 8 * 60 * 60;
export const MAX_ELEVATION_MINUTES = 30;

const ISSUER = "admin-console";
const AUDIENCE = "admin-console";

function key(secret: string) {
  return new TextEncoder().encode(secret);
}

export async function signSession(session: AdminSession, secret: string): Promise<string> {
  return new SignJWT({ name: session.name, role: session.role, sid: session.sessionId, amr: session.authMode, elev: session.elevation })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.adminId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key(secret));
}

/**
 * Returns the session, or null when the token is missing, tampered, expired, malformed,
 * or was minted by a different auth mode (a dev-picker token never works under SSO).
 */
export async function verifySession(token: string | undefined, secret: string, authMode: AdminSession["authMode"]): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), { issuer: ISSUER, audience: AUDIENCE, algorithms: ["HS256"] });
    if (!payload.sub || !isRole(payload.role) || typeof payload.name !== "string" || typeof payload.sid !== "string") return null;
    if (payload.amr !== authMode) return null;
    const elev = payload.elev as AdminSession["elevation"] | undefined;
    return {
      adminId: payload.sub,
      name: payload.name,
      role: payload.role,
      sessionId: payload.sid,
      authMode,
      elevation: elev && typeof elev.until === "number" && typeof elev.reason === "string" ? elev : undefined,
    };
  } catch {
    return null;
  }
}

export function isElevated(session: AdminSession, now = Date.now()): boolean {
  return !!session.elevation && session.elevation.until > now;
}
