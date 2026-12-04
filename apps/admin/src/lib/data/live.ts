import "server-only";
import { backendFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem";
import type { AdminDataSource, Probe, SystemHealth } from "./types";
import { MODULE_ROUTES } from "./modules";

/**
 * Calls the NestJS backend. Today the backend only has user-facing routes and
 * /health/*; the /v1/admin/* routes this console needs are listed in DASHBOARD_PLAN.md §4.
 * Until they exist, those calls fail with a clear "not built yet" error rather than
 * pretending — and actions that must be audited are refused (fail closed).
 */
function notBuilt(route: string): never {
  throw new ApiError(
    { type: "about:blank", title: `Backend route ${route} is not built yet`, status: 501, code: "admin_route_missing" },
    null,
  );
}

async function probe(name: string, path: string): Promise<Probe> {
  const started = performance.now();
  try {
    await backendFetch(path, { timeoutMs: 3000 });
    return { name, ok: true, latencyMs: Math.round(performance.now() - started) };
  } catch (e) {
    return { name, ok: false, latencyMs: null, detail: e instanceof ApiError ? e.problem.title : "Unreachable" };
  }
}

export const liveSource: AdminDataSource = {
  mode: "live",
  getModule: async (key) => notBuilt(MODULE_ROUTES[key]),
  revealContact: async () => notBuilt("POST /v1/admin/users/:id/pii-reveal"),
  listAuditLogs: async () => notBuilt("GET /v1/admin/audit-logs"),
  auditActions: async () => notBuilt("GET /v1/admin/audit-logs"),
  auditChainStatus: async () => notBuilt("GET /v1/admin/audit-logs/chain-status"),
  verifyAuditChain: async () => notBuilt("POST /v1/admin/audit-logs/verify"),
  appendAudit: async () => notBuilt("POST /v1/admin/audit-events"),
  getKpis: async () => notBuilt("GET /v1/admin/metrics/kpis"),

  async getSystemHealth(): Promise<SystemHealth> {
    const probes = await Promise.all([
      probe("API liveness (/health/live)", "/health/live"),
      probe("API readiness (/health/ready)", "/health/ready"),
    ]);
    // Outbox backlog, queue depth and SLOs need GET /v1/admin/metrics/system.
    return { checkedAt: new Date().toISOString(), probes, outboxBacklog: null, queueDepth: null, slos: [] };
  },
};
