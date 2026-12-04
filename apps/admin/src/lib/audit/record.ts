import "server-only";
import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import type { AdminSession } from "@/lib/auth/token";
import { dataSource } from "@/lib/data/source";

/**
 * Records a privileged admin action. Callers must await this BEFORE reporting success:
 * if the audit write fails, the action fails too (fail closed, FR-15).
 */
export async function recordAdminAction(
  session: Pick<AdminSession, "adminId" | "role">,
  action: string,
  opts: { target?: { type: string; id: string }; reason?: string } = {},
) {
  const requestId = (await headers()).get("x-request-id") ?? randomUUID();
  return dataSource().appendAudit({
    actor: { kind: "admin", id: session.adminId, role: session.role },
    action,
    target: opts.target,
    reason: opts.reason,
    requestId,
  });
}
