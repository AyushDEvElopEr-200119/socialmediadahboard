import { describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { isElevated, signSession, verifySession, type AdminSession } from "./token";

const SECRET = "x".repeat(48);
const session: AdminSession = { adminId: "dev-abc", name: "Dev Support", role: "support", sessionId: "s-1", authMode: "dev" };

describe("session token", () => {
  it("round-trips", async () => {
    const token = await signSession(session, SECRET);
    expect(await verifySession(token, SECRET, "dev")).toEqual({ ...session, elevation: undefined });
  });

  it("rejects a token signed with another secret", async () => {
    const token = await signSession(session, "y".repeat(48));
    expect(await verifySession(token, SECRET, "dev")).toBeNull();
  });

  it("rejects a tampered token", async () => {
    const token = await signSession(session, SECRET);
    const [h, p, s] = token.split(".");
    const payload = JSON.parse(Buffer.from(p, "base64url").toString());
    payload.role = "super_admin";
    const forged = [h, Buffer.from(JSON.stringify(payload)).toString("base64url"), s].join(".");
    expect(await verifySession(forged, SECRET, "dev")).toBeNull();
  });

  it("rejects an unknown role even when correctly signed", async () => {
    const token = await new SignJWT({ name: "x", role: "root", sid: "s", amr: "dev" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("a")
      .setIssuer("admin-console")
      .setAudience("admin-console")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(SECRET));
    expect(await verifySession(token, SECRET, "dev")).toBeNull();
  });

  it("rejects a dev-picker token when the console runs with SSO", async () => {
    const token = await signSession({ ...session, role: "super_admin" }, SECRET);
    expect(await verifySession(token, SECRET, "oidc")).toBeNull();
  });

  it("rejects missing tokens", async () => {
    expect(await verifySession(undefined, SECRET, "dev")).toBeNull();
    expect(await verifySession("not-a-jwt", SECRET, "dev")).toBeNull();
  });

  it("treats elevation as active only until it expires", () => {
    const now = 1_000_000;
    expect(isElevated({ ...session, elevation: { reason: "r", until: now + 1 } }, now)).toBe(true);
    expect(isElevated({ ...session, elevation: { reason: "r", until: now } }, now)).toBe(false);
    expect(isElevated(session, now)).toBe(false);
  });
});
