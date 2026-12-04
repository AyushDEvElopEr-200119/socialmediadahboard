import { randomUUID } from "node:crypto";
import { GENESIS_HASH, hashEntry, verifyChain } from "@/lib/audit/chain";
import type { AuditEntry, NewAuditEntry } from "@/lib/data/types";
import { seeded } from "./random";

/** Synthetic events shaped like the backend's audit rows. No PII: ids only. */
const SEED_EVENTS: { action: string; kind: "user" | "system"; target?: string }[] = [
  { action: "auth.otp_verified", kind: "user", target: "session" },
  { action: "auth.passkey_registered", kind: "user", target: "passkey" },
  { action: "auth.refresh_reuse_detected", kind: "system", target: "session" },
  { action: "verification.completed", kind: "user", target: "verification" },
  { action: "consent.granted", kind: "user", target: "consent" },
  { action: "consent.withdrawn", kind: "user", target: "consent" },
  { action: "profile.updated", kind: "user", target: "profile" },
  { action: "post.created", kind: "user", target: "post" },
  { action: "social.blocked", kind: "user", target: "user" },
  { action: "booking.state_changed", kind: "system", target: "booking" },
  { action: "booking.created", kind: "user", target: "booking" },
  { action: "data_export.requested", kind: "user", target: "rights_request" },
  { action: "deletion.requested", kind: "user", target: "rights_request" },
  { action: "deletion.crypto_shredded", kind: "system", target: "user" },
];

type Store = { entries: AuditEntry[] }; // ascending by seq

const g = globalThis as typeof globalThis & { __adminAuditStore?: Store };

function seedStore(): Store {
  const rnd = seeded(20261201);
  const entries: AuditEntry[] = [];
  const start = Date.now() - 3 * 24 * 60 * 60 * 1000;
  let at = start;
  for (let seq = 1; seq <= 160; seq++) {
    at += rnd.int(60, 1600) * 1000;
    const ev = rnd.pick(SEED_EVENTS);
    entries.push(
      link(entries, {
        seq,
        id: rnd.uuid(),
        at: new Date(at).toISOString(),
        actor: { kind: ev.kind, id: ev.kind === "system" ? "worker" : rnd.uuid() },
        action: ev.action,
        target: ev.target ? { type: ev.target, id: rnd.uuid() } : undefined,
        requestId: rnd.uuid(),
      }),
    );
  }
  return { entries };
}

function link(existing: AuditEntry[], entry: Omit<AuditEntry, "prevHash" | "hash">): AuditEntry {
  const prevHash = existing.at(-1)?.hash ?? GENESIS_HASH;
  const withPrev = { ...entry, prevHash };
  return { ...withPrev, hash: hashEntry(withPrev) };
}

export function auditStore(): Store {
  g.__adminAuditStore ??= seedStore();
  return g.__adminAuditStore;
}

export function appendToStore(input: NewAuditEntry): AuditEntry {
  const store = auditStore();
  const entry = link(store.entries, {
    ...input,
    seq: (store.entries.at(-1)?.seq ?? 0) + 1,
    id: randomUUID(),
    at: new Date().toISOString(),
  });
  store.entries.push(entry);
  return entry;
}

export function verifyStore() {
  return verifyChain(auditStore().entries);
}
