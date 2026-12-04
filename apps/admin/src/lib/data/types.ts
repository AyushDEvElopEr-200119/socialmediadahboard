import type { Role } from "@/lib/auth/roles";

export type ActorKind = "admin" | "user" | "system";

export type AuditEntry = {
  seq: number;
  id: string;
  at: string; // ISO, UTC
  actor: { kind: ActorKind; id: string; role?: Role };
  action: string;
  target?: { type: string; id: string };
  reason?: string;
  requestId: string;
  prevHash: string;
  hash: string;
};

export type NewAuditEntry = Omit<AuditEntry, "seq" | "id" | "at" | "prevHash" | "hash">;

export type Page<T> = { items: T[]; nextCursor: string | null };

export type AuditQuery = { cursor?: string; limit?: number; action?: string; actorKind?: ActorKind };

export type ChainStatus = {
  ok: boolean;
  checked: number;
  brokenAtSeq?: number;
  verifiedAt: string;
  source: "maintenance_job" | "console";
};

export type KpiRange = "7d" | "30d" | "90d";

export type Metric = {
  value: number;
  previous: number;
  /** 12 points, oldest first; the last point is the current period. */
  trend: number[];
  /** Whether a higher value is good (drives delta colour). */
  higherIsBetter: boolean;
};

export type Kpis = {
  range: KpiRange;
  asOf: string;
  northStar: Metric; // weekly successful social plans
  weeklyActiveSharers: Metric;
  d7Retention: Metric; // ratio 0..1
  bookingCompletion: Metric; // ratio
  refundRate: Metric; // ratio
  aiCostPerTaskPaise: Metric;
  aiTaskSuccess: Metric; // ratio
  reportsPer1kActive: Metric;
  medianModerationMs: Metric;
  funnel: { stage: string; count: number }[];
  verticals: { key: "events" | "hotels" | "flights" | "bus"; label: string; bookings: number; gmvPaise: number }[];
  aiClone: {
    activeClones: number;
    repliesSent: number;
    /** Share of clone replies that carried the "AI clone" label. Must be 1. */
    labelledShare: number;
    takeovers: number;
    plansDrafted: number;
    plansApproved: number;
    /** "Asks me first" actions (book and pay, accept invites) that went ahead without approval. Must be 0. */
    unapprovedBookings: number;
    datesMessagesByClone: number; // must be 0: the clone never chats in Dates
  };
  goodwill: {
    pointsIssued: number;
    pointsDeducted: number;
    openAppeals: number;
    medianScore: number;
    tiers: { tier: string; share: number }[];
  };
  dates: { matches: number; safetyPlanShared: number; checkInsCompleted: number; reportsPer1kMatches: number; verifiedShare: number };
  attention: AttentionItem[];
};

export type AttentionItem = {
  kind: "moderation" | "booking" | "goodwill" | "privacy" | "dates" | "ai";
  title: string;
  detail: string;
  count: number;
  /** Minutes the oldest item has waited. */
  oldestMinutes: number;
  slaMinutes: number;
  href: string;
};

export type Probe = { name: string; ok: boolean; latencyMs: number | null; detail?: string };

export type Slo = { name: string; target: string; current: string; status: "good" | "warning" | "critical" };

export type SystemHealth = {
  checkedAt: string;
  probes: Probe[];
  outboxBacklog: number | null;
  queueDepth: number | null;
  slos: Slo[];
};

import type { ModuleData, ModuleKey } from "./modules";

export interface AdminDataSource {
  getModule<K extends ModuleKey>(key: K): Promise<ModuleData[K]>;
  /** Full contact details for one user. Callers must check pii.reveal + elevation and audit first. */
  revealContact(userId: string): Promise<{ phone: string; email: string }>;
  readonly mode: "mock" | "live";
  listAuditLogs(query: AuditQuery): Promise<Page<AuditEntry>>;
  auditActions(): Promise<string[]>;
  auditChainStatus(): Promise<ChainStatus>;
  verifyAuditChain(): Promise<ChainStatus>;
  appendAudit(entry: NewAuditEntry): Promise<AuditEntry>;
  getKpis(range: KpiRange): Promise<Kpis>;
  getSystemHealth(): Promise<SystemHealth>;
}
