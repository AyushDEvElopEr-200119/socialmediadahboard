/**
 * Admin roles and permissions (FR-15). Roles are coarse; screens and actions check
 * permissions, so a role can be re-scoped without touching pages.
 */
export const ROLES = [
  "viewer",
  "moderator",
  "support",
  "bookings_ops",
  "finance",
  "privacy_officer",
  "partner_manager",
  "super_admin",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  viewer: "Viewer",
  moderator: "Moderator",
  support: "Support",
  bookings_ops: "Bookings ops",
  finance: "Finance",
  privacy_officer: "Privacy officer",
  partner_manager: "Partner manager",
  super_admin: "Super admin",
};

export type Permission =
  | "overview.view"
  | "health.view"
  | "audit.view"
  | "audit.verify"
  | "elevation.request"
  | "users.view"
  | "users.manage"
  | "pii.reveal"
  | "verification.view"
  | "moderation.view"
  | "moderation.act"
  | "appeals.decide"
  | "content.manage"
  | "bookings.view"
  | "bookings.act"
  | "payments.view"
  | "payments.refund"
  | "catalog.manage"
  | "privacy.view"
  | "privacy.act"
  | "ai.view"
  | "goodwill.view"
  | "communities.manage"
  | "flags.manage"
  | "team.manage";

const BASE: Permission[] = ["overview.view", "health.view", "ai.view"];

const GRANTS: Record<Role, Permission[]> = {
  viewer: BASE,
  moderator: [...BASE, "elevation.request", "users.view", "goodwill.view", "moderation.view", "moderation.act", "appeals.decide", "content.manage", "communities.manage"],
  support: [...BASE, "elevation.request", "users.view", "goodwill.view", "users.manage", "pii.reveal", "verification.view", "bookings.view"],
  bookings_ops: [...BASE, "elevation.request", "users.view", "bookings.view", "bookings.act", "catalog.manage"],
  finance: [...BASE, "elevation.request", "bookings.view", "payments.view", "payments.refund"],
  privacy_officer: [...BASE, "elevation.request", "users.view", "pii.reveal", "verification.view", "privacy.view", "privacy.act", "audit.view"],
  partner_manager: [...BASE, "elevation.request", "catalog.manage", "bookings.view"],
  super_admin: [], // filled below: every permission
};

const ALL: Permission[] = Array.from(new Set(Object.values(GRANTS).flat().concat(["audit.view", "audit.verify", "flags.manage", "team.manage"])));
GRANTS.super_admin = ALL;

/**
 * Actions that change user data, money, or platform config also need an active
 * just-in-time elevation, not just the role.
 */
export const ELEVATED: ReadonlySet<Permission> = new Set<Permission>([
  "pii.reveal",
  "users.manage",
  "payments.refund",
  "flags.manage",
  "team.manage",
  "privacy.act",
  "audit.verify",
]);

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return GRANTS[role].includes(permission);
}

export function permissionsFor(role: Role): readonly Permission[] {
  return GRANTS[role];
}
