import { describe, expect, it } from "vitest";
import type { AuditEntry } from "@/lib/data/types";
import { GENESIS_HASH, hashEntry, verifyChain } from "./chain";

function build(n: number): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (let seq = 1; seq <= n; seq++) {
    const base = {
      seq,
      id: `id-${seq}`,
      at: new Date(Date.UTC(2026, 11, 1, 0, seq)).toISOString(),
      actor: { kind: "admin" as const, id: "a1", role: "support" as const },
      action: "admin.login",
      requestId: `r-${seq}`,
      prevHash: out.at(-1)?.hash ?? GENESIS_HASH,
    };
    out.push({ ...base, hash: hashEntry(base) });
  }
  return out;
}

describe("audit hash chain", () => {
  it("verifies an untouched chain", () => {
    expect(verifyChain(build(20))).toEqual({ ok: true, checked: 20 });
  });

  it("detects an edited row", () => {
    const chain = build(10);
    chain[4] = { ...chain[4], reason: "covering my tracks" };
    expect(verifyChain(chain)).toMatchObject({ ok: false, brokenAtSeq: 5 });
  });

  it("detects a deleted row", () => {
    const chain = build(10);
    chain.splice(6, 1);
    expect(verifyChain(chain)).toMatchObject({ ok: false, brokenAtSeq: 8 });
  });

  it("does not depend on property order", () => {
    const [e] = build(1);
    const { hash, ...rest } = e;
    const reordered = Object.fromEntries(Object.entries(rest).reverse()) as typeof rest;
    expect(hashEntry(reordered)).toBe(hash);
  });
});
