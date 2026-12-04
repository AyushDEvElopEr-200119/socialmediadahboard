import { describe, expect, it } from "vitest";
import { mockSource } from "./index";

describe("mock data source", () => {
  it("paginates the audit log newest-first with a cursor", async () => {
    const first = await mockSource.listAuditLogs({ limit: 10 });
    expect(first.items).toHaveLength(10);
    expect(first.items[0].seq).toBeGreaterThan(first.items[9].seq);
    const second = await mockSource.listAuditLogs({ limit: 10, cursor: first.nextCursor! });
    expect(second.items[0].seq).toBe(first.items[9].seq - 1);
  });

  it("caps page size at 50", async () => {
    expect((await mockSource.listAuditLogs({ limit: 500 })).items).toHaveLength(50);
  });

  it("keeps the chain valid after appends", async () => {
    await mockSource.appendAudit({ actor: { kind: "admin", id: "a", role: "super_admin" }, action: "admin.login", requestId: "r" });
    const status = await mockSource.verifyAuditChain();
    expect(status.ok).toBe(true);
  });

  it("filters by action", async () => {
    const page = await mockSource.listAuditLogs({ action: "admin.login", limit: 50 });
    expect(page.items.every((e) => e.action === "admin.login")).toBe(true);
  });
});
