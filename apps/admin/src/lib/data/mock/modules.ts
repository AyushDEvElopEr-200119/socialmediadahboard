import type { ModuleData, ModuleKey, Severity, Tier, UserRow } from "@/lib/data/modules";
import { maskPhone } from "@/lib/pii/mask";
import { seeded } from "./random";

/** Synthetic people: first name + initial, never real persons. */
const FIRST = ["Aanya", "Rohan", "Meera", "Ishaan", "Riya", "Kabir", "Diya", "Arjun", "Sana", "Vihaan", "Tara", "Neel", "Zoya", "Aditya", "Kiara", "Dev", "Myra", "Yash", "Anika", "Reyansh"];
const LAST = ["K", "M", "S", "P", "R", "D", "B", "G", "N", "T"];
const CITIES = ["Mumbai", "Pune", "Bengaluru", "Delhi", "Goa", "Hyderabad"];

function person(rnd: ReturnType<typeof seeded>) {
  const f = rnd.pick(FIRST);
  const l = rnd.pick(LAST);
  return { name: `${f} ${l}.`, username: `${f.toLowerCase()}.${l.toLowerCase()}${rnd.int(1, 99)}` };
}

function shortId(rnd: ReturnType<typeof seeded>, prefix: string) {
  return `${prefix}_${rnd.uuid().slice(0, 8)}`;
}

function build(): ModuleData {
  const rnd = seeded(4242);

  const tiers: Tier[] = ["T0", "T1", "T1", "T2", "T2", "T2", "T3"];
  const users: UserRow[] = Array.from({ length: 16 }, (_, i) => {
    const p = person(rnd);
    const status = i === 3 ? "suspended" : i === 9 ? "deletion_pending" : "active";
    const id = shortId(rnd, "usr");
    return {
      id,
      ...p,
      phoneMasked: maskPhone(mockContact(id).phone),
      tier: rnd.pick(tiers),
      status,
      goodwill: rnd.int(180, 960),
      city: rnd.pick(CITIES),
      devices: rnd.int(1, 3),
      openReports: i === 3 ? 4 : rnd.next() < 0.15 ? rnd.int(1, 2) : 0,
      lastActiveMin: rnd.int(1, 4_000),
      joinedDaysAgo: rnd.int(1, 120),
    };
  });

  const sev = (): Severity => rnd.pick(["critical", "high", "high", "medium", "medium", "low"] as const);
  const SURFACES: { surface: string; reason: string; preview: string }[] = [
    { surface: "Reel", reason: "Harassment", preview: "Comment thread targeting the creator after a duet" },
    { surface: "Group chat", reason: "Scam / payment fraud", preview: "Message asking members to pay outside the trip cart" },
    { surface: "Reported DM", reason: "Unwanted contact", preview: "Reported with consent: repeated messages after block" },
    { surface: "Date profile", reason: "Fake profile", preview: "Photos reverse-match a public figure" },
    { surface: "Comment", reason: "Hate speech", preview: "Slur in reply on a community post" },
    { surface: "Plan", reason: "Unsafe meetup", preview: "Plan location changed to a private address last minute" },
    { surface: "Reel", reason: "Nudity", preview: "Classifier score 0.91, pending human review" },
    { surface: "Event listing", reason: "Misleading price", preview: "Listed price differs from provider checkout" },
  ];
  const reports = Array.from({ length: 12 }, () => {
    const s = rnd.pick(SURFACES);
    const severity = sev();
    const slaMin = { critical: 15, high: 60, medium: 240, low: 1440 }[severity];
    return {
      id: shortId(rnd, "rep"),
      ...s,
      severity,
      reporter: person(rnd).username,
      target: person(rnd).username,
      ageMin: rnd.int(2, slaMin * 1.6),
      slaMin,
      status: rnd.next() < 0.3 ? ("in_review" as const) : ("open" as const),
    };
  });

  return {
    users: { total: 184_220, newThisWeek: 6_412, suspended: 312, deletionPending: 88, rows: users },

    verification: {
      successRate: 0.923,
      tierMix: [
        { tier: "T0", label: "Registered", count: 41_300 },
        { tier: "T1", label: "Age-verified", count: 88_950 },
        { tier: "T2", label: "Identity-verified", count: 51_740 },
        { tier: "T3", label: "Creator / business", count: 2_230 },
      ],
      methods: [
        { method: "Aadhaar App (AVC)", attempts: 61_200, successRate: 0.94 },
        { method: "Aadhaar AVC + face", attempts: 34_800, successRate: 0.89 },
        { method: "DigiLocker", attempts: 22_400, successRate: 0.96 },
        { method: "Alternative ID + selfie", attempts: 5_900, successRate: 0.78 },
      ],
      duplicates: Array.from({ length: 4 }, () => ({
        id: shortId(rnd, "dup"),
        method: rnd.pick(["Aadhaar App (AVC)", "DigiLocker"]),
        matchedAccounts: rnd.int(2, 3),
        minutesAgo: rnd.int(5, 2_000),
        action: rnd.pick(["New account blocked", "Held for review"]),
      })),
      recent: Array.from({ length: 7 }, () => {
        const result = rnd.pick(["verified", "verified", "verified", "failed", "expired"] as const);
        return {
          id: shortId(rnd, "vs"),
          user: person(rnd).username,
          method: rnd.pick(["Aadhaar App (AVC)", "DigiLocker", "Aadhaar AVC + face"]),
          result,
          detail: result === "verified" ? "Attestation stored · last 4 + adult flag" : result === "failed" ? "Face match below threshold" : "Session TTL (10 min) passed",
          minutesAgo: rnd.int(1, 300),
        };
      }),
    },

    moderation: { reports },

    appeals: {
      rows: Array.from({ length: 8 }, (_, i) => ({
        id: shortId(rnd, "apl"),
        kind: i % 3 === 0 ? ("goodwill" as const) : ("moderation" as const),
        user: person(rnd).username,
        decision: i % 3 === 0 ? "−30 Goodwill · cancelled a plan late" : rnd.pick(["Reel removed · nudity", "7-day chat restriction", "Comment removed · harassment"]),
        appealText: rnd.pick(["My flight was cancelled, I have the airline SMS", "It was a swimsuit at the beach, not nudity", "We were joking, it's my brother", "The host moved the plan, not me"]),
        ageH: rnd.int(1, 70),
        firstReviewer: rnd.pick(["Moderator · Dev", "Moderator · Asha", "Support · Imran"]),
        status: rnd.pick(["awaiting_second_review", "open", "open", "upheld", "overturned"] as const),
      })),
    },

    content: {
      rows: Array.from({ length: 10 }, () => {
        const state = rnd.pick(["live", "live", "live", "held", "removed"] as const);
        return {
          id: shortId(rnd, "cnt"),
          type: rnd.pick(["reel", "reel", "post", "story"] as const),
          author: person(rnd).username,
          caption: rnd.pick(["Rooftop indie night was unreal", "Juhu beach clean-up, 64 of us!", "Trek crew · Kalsubai sunrise", "Veg food walk in Dadar", "Open mic comedy, round 2", "Goa with the gang 🌴"]),
          views: rnd.int(200, 48_000),
          reports: state === "live" ? rnd.int(0, 1) : rnd.int(2, 14),
          visibility: rnd.pick(["public", "public", "followers", "close_friends"] as const),
          state,
          hashMatch: state === "held" && rnd.next() < 0.5,
        };
      }),
    },

    datesSafety: {
      verifiedShare: 1,
      matches: 8_240,
      safetyPlanShared: 0.64,
      checkIns: 0.91,
      videoCallBeforeMeet: 0.38,
      reports: Array.from({ length: 5 }, () => ({
        id: shortId(rnd, "drp"),
        reporter: person(rnd).username,
        reported: person(rnd).username,
        reason: rnd.pick(["Didn't match photos", "Pressure to move off-app", "Asked for money", "Inappropriate messages", "No-show, then abusive"]),
        severity: sev(),
        ageMin: rnd.int(3, 400),
      })),
    },

    communities: {
      rows: [
        { name: "Mumbai Indie Gigs", members: 12_840, privacy: "public", moderators: 6, openReports: 3, events30d: 14, growth: 0.12 },
        { name: "Sahyadri Trek Crew", members: 8_310, privacy: "public", moderators: 4, openReports: 1, events30d: 9, growth: 0.08 },
        { name: "Bandra Food Walks", members: 5_620, privacy: "public", moderators: 3, openReports: 0, events30d: 11, growth: 0.15 },
        { name: "IIT-B Class of '27", members: 1_940, privacy: "private", moderators: 2, openReports: 2, events30d: 4, growth: 0.03 },
        { name: "Pune Board Gamers", members: 3_210, privacy: "public", moderators: 3, openReports: 0, events30d: 7, growth: 0.06 },
        { name: "Beach Clean-up Volunteers", members: 6_780, privacy: "public", moderators: 5, openReports: 0, events30d: 6, growth: 0.21 },
        { name: "Women Who Travel · Goa", members: 2_450, privacy: "private", moderators: 4, openReports: 1, events30d: 3, growth: 0.09 },
      ].map((c) => ({ id: shortId(rnd, "com"), ...c, privacy: c.privacy as "public" | "private" })),
    },

    goodwill: {
      issued: 412_800,
      deducted: 18_300,
      openAppeals: 27,
      tiers: [
        { tier: "Starter", share: 0.46 },
        { tier: "Silver", share: 0.31 },
        { tier: "Gold", share: 0.17 },
        { tier: "Platinum", share: 0.06 },
      ],
      rules: [
        { action: "Showed up for a plan", points: 40 },
        { action: "Community clean-up / volunteering", points: 120 },
        { action: "Gift received on a reel", points: 25 },
        { action: "Paid share before hold ended", points: 15 },
        { action: "Carpool to an event", points: 20 },
        { action: "Cancelled a plan late", points: -30 },
        { action: "Upheld report against you", points: -60 },
      ],
      ledger: Array.from({ length: 9 }, () => {
        const ev = rnd.pick([
          { event: "Showed up for Saturday plan", delta: 40 },
          { event: "Juhu beach clean-up", delta: 120 },
          { event: "Gift on reel", delta: 25 },
          { event: "Cancelled a plan late", delta: -30 },
          { event: "Paid share early", delta: 15 },
        ]);
        return { id: shortId(rnd, "gw"), user: person(rnd).username, ...ev, minutesAgo: rnd.int(1, 2_000), appealed: ev.delta < 0 && rnd.next() < 0.5 };
      }),
    },

    bookings: {
      rows: Array.from({ length: 12 }, () => {
        const v = rnd.pick(["flights", "hotels", "bus", "events", "events"] as const);
        const item = {
          flights: rnd.pick(["BOM → GOI · 06:10", "BOM → BLR · 09:45", "PNQ → DEL · 13:30"]),
          hotels: rnd.pick(["Candolim · 2 nights · 2 rooms", "Lonavala villa · 1 night"]),
          bus: rnd.pick(["Mumbai → Pune · AC seater", "Pune → Goa · sleeper"]),
          events: rnd.pick(["Rooftop Indie Night · GA ×2", "Open mic comedy ×4", "Beach shack DJ ×4"]),
        }[v];
        const amount = { flights: rnd.int(4_200, 9_800), hotels: rnd.int(5_000, 18_000), bus: rnd.int(450, 1_400), events: rnd.int(499, 3_200) }[v] * 100;
        return {
          id: shortId(rnd, "bkg"),
          vertical: v,
          user: person(rnd).username,
          item,
          amountPaise: amount,
          state: rnd.pick(["confirmed", "confirmed", "confirmed", "pending", "cancelled", "refund_pending", "refunded", "failed"]),
          provider: { flights: "[Airline adapter]", hotels: "[Hotel adapter]", bus: "[Bus adapter]", events: "[Ticketing adapter]" }[v],
          minutesAgo: rnd.int(1, 3_000),
        };
      }),
    },

    trips: {
      rows: [
        { name: "Goa with the gang", members: 4, paid: 2, items: ["Flights BOM → GOI", "Hotel · Candolim", "Beach shack DJ"], holdMinutesLeft: 14, status: "collecting" as const },
        { name: "Kalsubai sunrise trek", members: 9, paid: 9, items: ["Bus Mumbai → Bari", "Guide booking"], holdMinutesLeft: 0, status: "booked" as const },
        { name: "Lonavala weekend", members: 6, paid: 3, items: ["Villa · 1 night", "Bus ×6"], holdMinutesLeft: 0, status: "hold_expired" as const },
        { name: "Indie night squad", members: 5, paid: 4, items: ["Rooftop Indie Night ×5"], holdMinutesLeft: 32, status: "collecting" as const },
        { name: "Pondy long weekend", members: 3, paid: 3, items: ["Flights MAA", "Hotel · White Town"], holdMinutesLeft: 0, status: "booked" as const },
      ].map((t) => ({ id: shortId(rnd, "trp"), organiser: person(rnd).username, totalPaise: rnd.int(8_000, 60_000) * 100, ...t })),
    },

    exceptions: {
      rows: [
        { vertical: "Flights", kind: "Provider timeout", detail: "No confirmation 30 s after payment captured", provider: "[Airline adapter]" },
        { vertical: "Hotels", kind: "Payment / provider mismatch", detail: "Gateway captured, provider shows no reservation", provider: "[Hotel adapter]" },
        { vertical: "Events", kind: "Duplicate webhook", detail: "Second 'confirmed' webhook with a new reference", provider: "[Ticketing adapter]" },
        { vertical: "Bus", kind: "Refund stuck", detail: "Refund initiated 26 h ago, gateway still pending", provider: "[Bus adapter]" },
        { vertical: "Hotels", kind: "Provider timeout", detail: "Availability changed during checkout", provider: "[Hotel adapter]" },
      ].map((e) => ({ id: shortId(rnd, "exc"), bookingId: shortId(rnd, "bkg"), ageMin: rnd.int(8, 1_600), amountPaise: rnd.int(900, 18_000) * 100, ...e })),
    },

    payments: {
      gmvPaise: 4_86_20_000_00,
      refundsPaise: 9_14_000_00,
      goodwillCreditsPaise: 3_42_500_00,
      upiWithdrawalsPaise: 1_18_900_00,
      recon: Array.from({ length: 7 }, (_, i) => {
        const g = rnd.int(55_00_000, 78_00_000) * 100;
        const off = i === 2 ? 1_299_00 : 0;
        return { date: new Date(Date.now() - (i + 1) * 86_400_000).toISOString().slice(0, 10), gatewayPaise: g, providerPaise: g - off, ledgerPaise: g };
      }),
      attempts: Array.from({ length: 8 }, () => ({
        id: shortId(rnd, "pay"),
        method: rnd.pick(["UPI", "UPI", "UPI", "Card", "Netbanking"]),
        amountPaise: rnd.int(499, 18_000) * 100,
        status: rnd.pick(["captured", "captured", "captured", "failed", "refunded", "pending"] as const),
        minutesAgo: rnd.int(1, 600),
      })),
    },

    catalog: {
      rows: [
        { name: "[Airline adapter]", vertical: "Flights", health: "healthy" as const, p95ms: 820, listings: 1_240, freshnessMin: 2, confirmRate: 0.991 },
        { name: "[Hotel adapter]", vertical: "Hotels", health: "degraded" as const, p95ms: 2_400, listings: 3_860, freshnessMin: 18, confirmRate: 0.962 },
        { name: "[Bus adapter]", vertical: "Bus", health: "healthy" as const, p95ms: 640, listings: 920, freshnessMin: 4, confirmRate: 0.985 },
        { name: "[Ticketing adapter]", vertical: "Events", health: "healthy" as const, p95ms: 510, listings: 410, freshnessMin: 1, confirmRate: 0.997 },
        { name: "[Dining adapter]", vertical: "Dining", health: "down" as const, p95ms: 0, listings: 0, freshnessMin: 240, confirmRate: 0 },
      ],
    },

    aiClone: {
      activeClones: 9_310,
      repliesSent: 26_400,
      labelledShare: 1,
      takeovers: 1_870,
      autoActions: [
        { action: "Reply to friends when busy", enabledShare: 0.58 },
        { action: "Suggest plans and hold spots", enabledShare: 0.71 },
        { action: "Find date ideas for matches", enabledShare: 0.33 },
      ],
      askFirst: [
        { action: "Book and pay", requests: 2_140, approved: 1_610, bypassed: 0 },
        { action: "Accept invites in my name", requests: 3_880, approved: 3_020, bypassed: 0 },
      ],
      flagged: Array.from({ length: 5 }, () => ({
        id: shortId(rnd, "clf"),
        user: person(rnd).username,
        chat: rnd.pick(["Group chat", "1:1 chat"]),
        reason: rnd.pick(["“Didn't sound like me”", "Agreed to a time I can't make", "Too formal for this friend", "Replied in English, I use Hinglish"]),
        minutesAgo: rnd.int(5, 900),
      })),
    },

    ai: {
      tasks: [
        { task: "AI Plan (planner)", requests: 48_200, costPaise: 1_92_800_00, p95ms: 4_600, success: 0.81, refusals: 0.012, consentDenied: 310 },
        { task: "Clone replies", requests: 26_400, costPaise: 39_600_00, p95ms: 1_100, success: 0.93, refusals: 0.004, consentDenied: 1_240 },
        { task: "Captions & stickers", requests: 31_900, costPaise: 22_300_00, p95ms: 900, success: 0.95, refusals: 0.02, consentDenied: 0 },
        { task: "Translation", requests: 12_700, costPaise: 5_100_00, p95ms: 600, success: 0.98, refusals: 0, consentDenied: 0 },
        { task: "Chat summaries", requests: 4_300, costPaise: 8_600_00, p95ms: 2_200, success: 0.9, refusals: 0.01, consentDenied: 2_870 },
        { task: "Date ideas", requests: 6_100, costPaise: 9_800_00, p95ms: 2_900, success: 0.86, refusals: 0.006, consentDenied: 90 },
      ],
      models: [
        { name: "Hosted model A (zero retention)", role: "Planner, summaries", share: 0.54 },
        { name: "Hosted model B (zero retention)", role: "Captions, clone replies", share: 0.31 },
        { name: "Self-hosted open model (India)", role: "Moderation, embeddings", share: 0.15 },
      ],
    },

    privacy: {
      requests: Array.from({ length: 9 }, () => {
        const type = rnd.pick(["export", "export", "deletion", "withdrawal", "grievance"] as const);
        const slaH = { export: 72, deletion: 720, withdrawal: 24, grievance: 24 }[type];
        return {
          id: shortId(rnd, "rr"),
          type,
          user: person(rnd).username,
          receivedH: rnd.int(1, Math.round(slaH * 1.1)),
          slaH,
          status: type === "deletion" ? "In 14-day grace" : rnd.pick(["Queued", "Processing", "Ready"]),
        };
      }),
      purposes: [
        { purpose: "account", optIn: 1 },
        { purpose: "safety", optIn: 1 },
        { purpose: "personalisation", optIn: 0.82 },
        { purpose: "ai_captions", optIn: 0.67 },
        { purpose: "ai_planner", optIn: 0.74 },
        { purpose: "ai_chat_summary", optIn: 0.29 },
        { purpose: "location_live", optIn: 0.18 },
        { purpose: "contacts_sync", optIn: 0.41 },
        { purpose: "marketing", optIn: 0.22 },
        { purpose: "analytics", optIn: 0.63 },
        { purpose: "identity_verification", optIn: 0.71 },
      ],
    },

    flags: {
      rows: [
        { key: "ai_clone_group_replies", description: "Let clones reply in group chats", dev: true, staging: true, prod: 0.25, owner: "AI team", updatedDaysAgo: 2 },
        { key: "dates_video_check", description: "Suggest a video call before first date", dev: true, staging: true, prod: 1, owner: "Trust & Safety", updatedDaysAgo: 9 },
        { key: "goodwill_upi_withdraw", description: "Withdraw Goodwill credits to UPI", dev: true, staging: true, prod: 0.1, owner: "Payments", updatedDaysAgo: 1 },
        { key: "trip_cart_split", description: "Split trip cart 4 ways with UPI requests", dev: true, staging: true, prod: 1, owner: "Commerce", updatedDaysAgo: 14 },
        { key: "bus_women_only_seats", description: "Show women-only seats on bus maps", dev: true, staging: true, prod: 1, owner: "Commerce", updatedDaysAgo: 21 },
        { key: "kindness_streak_2x", description: "Day-8 streak doubles points", dev: true, staging: false, prod: 0, owner: "Community", updatedDaysAgo: 3 },
      ],
    },

    team: {
      admins: [
        { name: "Asha R.", role: "Moderator", lastActiveMin: 4, elevations30d: 2 },
        { name: "Dev P.", role: "Moderator", lastActiveMin: 38, elevations30d: 0 },
        { name: "Imran S.", role: "Support", lastActiveMin: 12, elevations30d: 11 },
        { name: "Neha K.", role: "Finance", lastActiveMin: 260, elevations30d: 6 },
        { name: "Farhan A.", role: "Bookings ops", lastActiveMin: 7, elevations30d: 4 },
        { name: "Lata V.", role: "Privacy officer", lastActiveMin: 1_440, elevations30d: 3 },
        { name: "Karan M.", role: "Super admin", lastActiveMin: 90, elevations30d: 1 },
      ],
      elevations: [
        { admin: "Imran S.", reason: "SUP-1042: confirm account owner before unlock", minutes: 15, daysAgo: 0 },
        { admin: "Neha K.", reason: "Refund for duplicate hotel capture (exc_…)", minutes: 15, daysAgo: 1 },
        { admin: "Lata V.", reason: "Grievance GRV-88: verify deletion completed", minutes: 30, daysAgo: 2 },
        { admin: "Karan M.", reason: "Roll goodwill_upi_withdraw to 10%", minutes: 5, daysAgo: 1 },
      ],
    },
  };
}

const g = globalThis as typeof globalThis & { __adminModules?: ModuleData };

export function mockModule<K extends ModuleKey>(key: K): ModuleData[K] {
  g.__adminModules ??= build();
  return g.__adminModules[key];
}

/** Synthetic contact values revealed only through the audited, elevated PII-reveal action. Not real numbers. */
export function mockContact(userId: string): { phone: string; email: string } {
  const digits = [...userId].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100_000, 7);
  return { phone: `+91 70000 ${String(digits).padStart(5, "0")}`, email: `${userId}@example.invalid` };
}
