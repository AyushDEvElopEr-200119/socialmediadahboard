import type { AdminDataSource, AuditQuery, ChainStatus, KpiRange, Kpis, Metric, SystemHealth } from "@/lib/data/types";
import { appendToStore, auditStore, verifyStore } from "./audit-store";
import { seeded } from "./random";
import { mockContact, mockModule } from "./modules";

const g = globalThis as typeof globalThis & { __adminChainStatus?: ChainStatus };

function encodeCursor(seq: number) {
  return Buffer.from(String(seq)).toString("base64url");
}
function decodeCursor(cursor?: string): number | undefined {
  if (!cursor) return undefined;
  const n = Number(Buffer.from(cursor, "base64url").toString());
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

function metric(rnd: ReturnType<typeof seeded>, value: number, change: number, higherIsBetter: boolean, noise = 0.06): Metric {
  const previous = value / (1 + change);
  const trend = Array.from({ length: 12 }, (_, i) => {
    const base = previous + ((value - previous) * i) / 11;
    return i === 11 ? value : base * (1 + (rnd.next() - 0.5) * noise);
  });
  return { value, previous, trend, higherIsBetter };
}

const SCALE: Record<KpiRange, number> = { "7d": 1, "30d": 4.2, "90d": 12.6 };

function mockKpis(range: KpiRange): Kpis {
  const rnd = seeded(range === "7d" ? 7 : range === "30d" ? 30 : 90);
  const s = SCALE[range];
  return {
    range,
    asOf: new Date().toISOString(),
    northStar: metric(rnd, Math.round(1284 * s), 0.118, true),
    weeklyActiveSharers: metric(rnd, 18_420, 0.064, true),
    d7Retention: metric(rnd, 0.312, 0.027, true, 0.03),
    bookingCompletion: metric(rnd, 0.874, -0.012, true, 0.02),
    refundRate: metric(rnd, 0.031, 0.094, false, 0.1),
    aiCostPerTaskPaise: metric(rnd, 42, -0.081, false),
    aiTaskSuccess: metric(rnd, 0.81, 0.035, true, 0.03),
    reportsPer1kActive: metric(rnd, 3.2, -0.05, false, 0.12),
    medianModerationMs: metric(rnd, 38 * 60_000, 0.21, false, 0.1),
    funnel: [
      { stage: "Discovered", count: Math.round(182_400 * s) },
      { stage: "Viewed detail", count: Math.round(46_100 * s) },
      { stage: "Started checkout", count: Math.round(9_850 * s) },
      { stage: "Booking confirmed", count: Math.round(7_420 * s) },
      { stage: "Attended & shared", count: Math.round(3_180 * s) },
    ],
    verticals: [
      { key: "events", label: "Events & nightlife", bookings: Math.round(3_940 * s), gmvPaise: Math.round(3_940 * s) * 89_900 },
      { key: "hotels", label: "Hotels", bookings: Math.round(1_260 * s), gmvPaise: Math.round(1_260 * s) * 4_12_000 },
      { key: "flights", label: "Flights", bookings: Math.round(1_480 * s), gmvPaise: Math.round(1_480 * s) * 5_64_000 },
      { key: "bus", label: "Bus", bookings: Math.round(740 * s), gmvPaise: Math.round(740 * s) * 78_000 },
    ],
    aiClone: {
      activeClones: 9_310,
      repliesSent: Math.round(26_400 * s),
      labelledShare: 1,
      takeovers: Math.round(1_870 * s),
      plansDrafted: Math.round(5_120 * s),
      plansApproved: Math.round(3_390 * s),
      unapprovedBookings: 0,
      datesMessagesByClone: 0,
    },
    goodwill: {
      pointsIssued: Math.round(412_800 * s),
      pointsDeducted: Math.round(18_300 * s),
      openAppeals: 27,
      medianScore: 612,
      tiers: [
        { tier: "Starter", share: 0.46 },
        { tier: "Silver", share: 0.31 },
        { tier: "Gold", share: 0.17 },
        { tier: "Platinum", share: 0.06 },
      ],
    },
    dates: { matches: Math.round(8_240 * s), safetyPlanShared: 0.64, checkInsCompleted: 0.91, reportsPer1kMatches: 2.4, verifiedShare: 1 },
    attention: [
      { kind: "moderation", title: "Reports past SLA", detail: "Reels and group chats · high severity first", count: 14, oldestMinutes: 96, slaMinutes: 60, href: "/moderation" },
      { kind: "booking", title: "Bookings stuck in pending", detail: "Provider did not confirm · 2 flight, 3 hotel", count: 5, oldestMinutes: 41, slaMinutes: 30, href: "/exceptions" },
      { kind: "dates", title: "Dates safety reports", detail: "Verified members · needs a senior reviewer", count: 3, oldestMinutes: 22, slaMinutes: 30, href: "/dates-safety" },
      { kind: "goodwill", title: "Goodwill appeals", detail: "Mostly late-cancellation deductions", count: 27, oldestMinutes: 1_380, slaMinutes: 2_880, href: "/goodwill" },
      { kind: "privacy", title: "Data export requests", detail: "Due within 72 h of request", count: 8, oldestMinutes: 2_100, slaMinutes: 4_320, href: "/privacy" },
      { kind: "ai", title: "Clone takeovers flagged", detail: "Users said a clone reply didn't sound like them", count: 11, oldestMinutes: 300, slaMinutes: 1_440, href: "/ai-clone" },
    ],
  };
}

function mockHealth(): SystemHealth {
  return {
    checkedAt: new Date().toISOString(),
    probes: [
      { name: "API liveness (/health/live)", ok: true, latencyMs: 4 },
      { name: "API readiness (/health/ready)", ok: true, latencyMs: 19 },
      { name: "Core database (social_core)", ok: true, latencyMs: 3 },
      { name: "Identity vault (via identity service)", ok: true, latencyMs: 6 },
      { name: "Redis", ok: true, latencyMs: 1 },
      { name: "RabbitMQ", ok: true, latencyMs: 2 },
    ],
    outboxBacklog: 12,
    queueDepth: 34,
    slos: [
      { name: "Feed read p95", target: "≤ 250 ms", current: "212 ms", status: "good" },
      { name: "Write p95 (post, message, vote)", target: "≤ 400 ms", current: "388 ms", status: "warning" },
      { name: "Chat delivery p95", target: "≤ 500 ms", current: "431 ms", status: "good" },
      { name: "Social core availability (30 d)", target: "99.9%", current: "99.96%", status: "good" },
      { name: "Booking & payments availability (30 d)", target: "99.95%", current: "99.97%", status: "good" },
      { name: "AI planner first response p95", target: "≤ 4 s", current: "4.6 s", status: "critical" },
    ],
  };
}

export const mockSource: AdminDataSource = {
  mode: "mock",

  async getModule(key) {
    return mockModule(key);
  },

  async revealContact(userId) {
    return mockContact(userId);
  },

  async listAuditLogs({ cursor, limit = 25, action, actorKind }: AuditQuery) {
    const before = decodeCursor(cursor);
    const size = Math.min(Math.max(limit, 1), 50);
    const matches = [...auditStore().entries]
      .reverse()
      .filter((e) => (before === undefined || e.seq < before) && (!action || e.action === action) && (!actorKind || e.actor.kind === actorKind));
    const items = matches.slice(0, size);
    return { items, nextCursor: matches.length > size ? encodeCursor(items.at(-1)!.seq) : null };
  },

  async auditActions() {
    return Array.from(new Set(auditStore().entries.map((e) => e.action))).sort();
  },

  async auditChainStatus() {
    g.__adminChainStatus ??= { ...toStatus(verifyStore()), source: "maintenance_job" };
    return g.__adminChainStatus;
  },

  async verifyAuditChain() {
    g.__adminChainStatus = { ...toStatus(verifyStore()), source: "console" };
    return g.__adminChainStatus;
  },

  async appendAudit(entry) {
    return appendToStore(entry);
  },

  async getKpis(range) {
    return mockKpis(range);
  },

  async getSystemHealth() {
    return mockHealth();
  },
};

function toStatus(check: ReturnType<typeof verifyStore>): Omit<ChainStatus, "source"> {
  return { ok: check.ok, checked: check.checked, brokenAtSeq: check.ok ? undefined : check.brokenAtSeq, verifiedAt: new Date().toISOString() };
}
