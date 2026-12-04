import { createHash } from "node:crypto";
import type { AuditEntry } from "@/lib/data/types";

export const GENESIS_HASH = "0".repeat(64);

type Hashable = Omit<AuditEntry, "hash">;

/** Stable JSON: object keys sorted, so the hash does not depend on property order. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** hash = sha256(prevHash + canonical(entry without hash)), matching the backend's prev_hash -> hash chain. */
export function hashEntry(entry: Hashable): string {
  return createHash("sha256").update(entry.prevHash).update(canonical(entry)).digest("hex");
}

export type ChainCheck = { ok: true; checked: number } | { ok: false; checked: number; brokenAtSeq: number };

/** Walks entries in ascending seq order and reports the first entry whose link or hash is wrong. */
export function verifyChain(entriesAscending: AuditEntry[]): ChainCheck {
  let prev = GENESIS_HASH;
  for (let i = 0; i < entriesAscending.length; i++) {
    const e = entriesAscending[i];
    const { hash, ...rest } = e;
    if (e.prevHash !== prev || hashEntry(rest) !== hash) {
      return { ok: false, checked: i, brokenAtSeq: e.seq };
    }
    prev = hash;
  }
  return { ok: true, checked: entriesAscending.length };
}
