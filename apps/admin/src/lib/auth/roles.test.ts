import { describe, expect, it } from "vitest";
import { ELEVATED, ROLES, hasPermission, isRole, permissionsFor } from "./roles";

describe("roles", () => {
  it("gives every role the base read permissions", () => {
    for (const role of ROLES) {
      expect(hasPermission(role, "overview.view")).toBe(true);
      expect(hasPermission(role, "health.view")).toBe(true);
    }
  });

  it("keeps viewers read-only", () => {
    expect(permissionsFor("viewer").some((p) => ELEVATED.has(p))).toBe(false);
    expect(hasPermission("viewer", "elevation.request")).toBe(false);
    expect(hasPermission("viewer", "audit.view")).toBe(false);
  });

  it("limits the audit log to super admins and the privacy officer", () => {
    const withAudit = ROLES.filter((r) => hasPermission(r, "audit.view"));
    expect(withAudit.sort()).toEqual(["privacy_officer", "super_admin"]);
    expect(ROLES.filter((r) => hasPermission(r, "audit.verify"))).toEqual(["super_admin"]);
  });

  it("does not let moderators touch money or PII", () => {
    expect(hasPermission("moderator", "payments.refund")).toBe(false);
    expect(hasPermission("moderator", "pii.reveal")).toBe(false);
  });

  it("gives super admin every permission any other role has", () => {
    const all = new Set(ROLES.flatMap((r) => permissionsFor(r)));
    for (const p of all) expect(hasPermission("super_admin", p)).toBe(true);
  });

  it("validates role strings", () => {
    expect(isRole("finance")).toBe(true);
    expect(isRole("root")).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});
