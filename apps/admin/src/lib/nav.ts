import type { Permission } from "@/lib/auth/roles";
import type { IconName } from "@/components/icons";

export type NavItem = {
  slug: string;
  label: string;
  icon: IconName;
  permission: Permission;
  /** Console phase that delivers the screen (DASHBOARD_PLAN.md §5). */
  phase: "P0" | "P1" | "P2" | "P3" | "P4";
  summary: string;
};

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Overview",
    items: [{ slug: "overview", label: "Overview", icon: "home", permission: "overview.view", phase: "P0", summary: "North-star and product KPIs (PRD §13)." }],
  },
  {
    group: "People",
    items: [
      { slug: "users", label: "Users", icon: "users", permission: "users.view", phase: "P1", summary: "Search by phone (HMAC lookup) or username; sessions, devices, tier, consents." },
      { slug: "verification", label: "Verification", icon: "shield", permission: "verification.view", phase: "P1", summary: "Tier T0–T3 mix, success rate, duplicate-credential flags. Attestations only, never vault data." },
    ],
  },
  {
    group: "Trust & Safety",
    items: [
      { slug: "moderation", label: "Moderation queue", icon: "flag", permission: "moderation.view", phase: "P1", summary: "Reports on reels, chats, dates and plans by severity and SLA, with attributed actions." },
      { slug: "appeals", label: "Appeals", icon: "scale", permission: "appeals.decide", phase: "P2", summary: "Moderation and Goodwill appeals with a second-reviewer rule." },
      { slug: "content", label: "Reels & content", icon: "image", permission: "content.manage", phase: "P1", summary: "Reel and post lookup, visibility, soft-delete and restore, hash-match holds." },
      { slug: "dates-safety", label: "Dates safety", icon: "heart", permission: "moderation.view", phase: "P2", summary: "18+ verified-only Dates: reports, safety check-ins, and confirming the AI clone never chats in Dates." },
      { slug: "communities", label: "Communities", icon: "group", permission: "communities.manage", phase: "P2", summary: "Communities, moderators and reports." },
    ],
  },
  {
    group: "Community",
    items: [
      { slug: "goodwill", label: "Goodwill", icon: "leaf", permission: "goodwill.view", phase: "P2", summary: "Goodwill points issued and deducted, tiers, streaks, and appeals. Every change is listed and appealable." },
    ],
  },
  {
    group: "Commerce",
    items: [
      { slug: "bookings", label: "Bookings", icon: "ticket", permission: "bookings.view", phase: "P3", summary: "Flights, hotels, bus and events: search and state timeline; money shown from integer paise." },
      { slug: "trips", label: "Group trips & splits", icon: "split", permission: "bookings.view", phase: "P3", summary: "Trip carts, seat and room holds, UPI split requests and who has paid." },
      { slug: "exceptions", label: "Exceptions", icon: "alert", permission: "bookings.act", phase: "P3", summary: "Stuck and unreconciled bookings: re-query, fail, refund." },
      { slug: "payments", label: "Payments & ledger", icon: "card", permission: "payments.view", phase: "P3", summary: "Payment attempts, refunds, Goodwill-credit redemptions, UPI withdrawals, daily ledger reconciliation." },
      { slug: "catalog", label: "Catalog & providers", icon: "store", permission: "catalog.manage", phase: "P3", summary: "Airline, hotel, bus and event providers: adapter health, listing freshness." },
    ],
  },
  {
    group: "AI",
    items: [
      { slug: "ai-clone", label: "AI clone oversight", icon: "sparkles", permission: "ai.view", phase: "P2", summary: "Clone replies (always labelled), takeovers, drafted plans and 'asks me first' approvals." },
      { slug: "ai", label: "AI usage & cost", icon: "bolt", permission: "ai.view", phase: "P2", summary: "Requests, cost per task, latency, consent-denied calls." },
    ],
  },
  {
    group: "Privacy",
    items: [{ slug: "privacy", label: "DPDP rights", icon: "lock", permission: "privacy.view", phase: "P1", summary: "Export, deletion, consent withdrawal and grievances with SLA timers." }],
  },
  {
    group: "Platform",
    items: [
      { slug: "audit", label: "Audit log", icon: "scroll", permission: "audit.view", phase: "P0", summary: "Append-only, hash-chained log of every privileged action." },
      { slug: "health", label: "System health", icon: "activity", permission: "health.view", phase: "P0", summary: "Health probes, outbox backlog, SLOs." },
      { slug: "flags", label: "Feature flags", icon: "toggle", permission: "flags.manage", phase: "P2", summary: "Per-environment rollout; changes need elevation." },
      { slug: "team", label: "Admin team", icon: "userCog", permission: "team.manage", phase: "P2", summary: "Admins, roles and elevation history." },
    ],
  },
];

export function findNavItem(slug: string): NavItem | undefined {
  return NAV.flatMap((g) => g.items).find((i) => i.slug === slug);
}
