/** Data shapes for the inner console screens. Mock today; each maps to a /v1/admin/* route (DASHBOARD_PLAN.md §4). */

export type Tier = "T0" | "T1" | "T2" | "T3";
export type Severity = "critical" | "high" | "medium" | "low";

export type UserRow = {
  id: string;
  name: string;
  username: string;
  /** Masked server-side; the full value needs pii.reveal + elevation + an audit row. */
  phoneMasked: string;
  tier: Tier;
  status: "active" | "suspended" | "deletion_pending";
  goodwill: number;
  city: string;
  devices: number;
  openReports: number;
  lastActiveMin: number;
  joinedDaysAgo: number;
};

export type ModuleData = {
  users: { total: number; newThisWeek: number; suspended: number; deletionPending: number; rows: UserRow[] };
  verification: {
    successRate: number;
    tierMix: { tier: Tier; label: string; count: number }[];
    methods: { method: string; attempts: number; successRate: number }[];
    duplicates: { id: string; method: string; matchedAccounts: number; minutesAgo: number; action: string }[];
    recent: { id: string; user: string; method: string; result: "verified" | "failed" | "expired"; detail: string; minutesAgo: number }[];
  };
  moderation: {
    reports: { id: string; surface: string; reason: string; severity: Severity; reporter: string; target: string; preview: string; ageMin: number; slaMin: number; status: "open" | "in_review" }[];
  };
  appeals: {
    rows: { id: string; kind: "moderation" | "goodwill"; user: string; decision: string; appealText: string; ageH: number; firstReviewer: string; status: "awaiting_second_review" | "open" | "upheld" | "overturned" }[];
  };
  content: {
    rows: { id: string; type: "reel" | "post" | "story"; author: string; caption: string; views: number; reports: number; visibility: "public" | "close_friends" | "followers"; state: "live" | "held" | "removed"; hashMatch: boolean }[];
  };
  datesSafety: {
    verifiedShare: number;
    matches: number;
    safetyPlanShared: number;
    checkIns: number;
    videoCallBeforeMeet: number;
    reports: { id: string; reporter: string; reported: string; reason: string; severity: Severity; ageMin: number }[];
  };
  communities: { rows: { id: string; name: string; members: number; privacy: "public" | "private"; moderators: number; openReports: number; events30d: number; growth: number }[] };
  goodwill: {
    issued: number;
    deducted: number;
    openAppeals: number;
    tiers: { tier: string; share: number }[];
    rules: { action: string; points: number }[];
    ledger: { id: string; user: string; event: string; delta: number; minutesAgo: number; appealed: boolean }[];
  };
  bookings: {
    rows: { id: string; vertical: "flights" | "hotels" | "bus" | "events"; user: string; item: string; amountPaise: number; state: string; provider: string; minutesAgo: number }[];
  };
  trips: {
    rows: { id: string; name: string; organiser: string; members: number; paid: number; totalPaise: number; holdMinutesLeft: number; items: string[]; status: "collecting" | "booked" | "hold_expired" }[];
  };
  exceptions: {
    rows: { id: string; bookingId: string; vertical: string; kind: string; detail: string; ageMin: number; amountPaise: number; provider: string }[];
  };
  payments: {
    gmvPaise: number;
    refundsPaise: number;
    goodwillCreditsPaise: number;
    upiWithdrawalsPaise: number;
    recon: { date: string; gatewayPaise: number; providerPaise: number; ledgerPaise: number }[];
    attempts: { id: string; method: string; amountPaise: number; status: "captured" | "failed" | "refunded" | "pending"; minutesAgo: number }[];
  };
  catalog: { rows: { name: string; vertical: string; health: "healthy" | "degraded" | "down"; p95ms: number; listings: number; freshnessMin: number; confirmRate: number }[] };
  aiClone: {
    activeClones: number;
    repliesSent: number;
    labelledShare: number;
    takeovers: number;
    autoActions: { action: string; enabledShare: number }[];
    askFirst: { action: string; requests: number; approved: number; bypassed: number }[];
    flagged: { id: string; user: string; chat: string; reason: string; minutesAgo: number }[];
  };
  ai: {
    tasks: { task: string; requests: number; costPaise: number; p95ms: number; success: number; refusals: number; consentDenied: number }[];
    models: { name: string; role: string; share: number }[];
  };
  privacy: {
    requests: { id: string; type: "export" | "deletion" | "withdrawal" | "grievance"; user: string; receivedH: number; slaH: number; status: string }[];
    purposes: { purpose: string; optIn: number }[];
  };
  flags: { rows: { key: string; description: string; dev: boolean; staging: boolean; prod: number; owner: string; updatedDaysAgo: number }[] };
  team: {
    admins: { name: string; role: string; lastActiveMin: number; elevations30d: number }[];
    elevations: { admin: string; reason: string; minutes: number; daysAgo: number }[];
  };
};

export type ModuleKey = keyof ModuleData;

export const MODULE_ROUTES: Record<ModuleKey, string> = {
  users: "POST /v1/admin/users/search",
  verification: "GET /v1/admin/verification/stats",
  moderation: "GET /v1/admin/reports",
  appeals: "GET /v1/admin/appeals",
  content: "GET /v1/admin/content",
  datesSafety: "GET /v1/admin/dates/safety",
  communities: "GET /v1/admin/communities",
  goodwill: "GET /v1/admin/goodwill",
  bookings: "GET /v1/admin/bookings",
  trips: "GET /v1/admin/trips",
  exceptions: "GET /v1/admin/bookings/exceptions",
  payments: "GET /v1/admin/payments",
  catalog: "GET /v1/admin/providers",
  aiClone: "GET /v1/admin/ai/clone",
  ai: "GET /v1/admin/ai/usage",
  privacy: "GET /v1/admin/privacy/requests",
  flags: "GET /v1/admin/feature-flags",
  team: "GET /v1/admin/admin-users",
};
