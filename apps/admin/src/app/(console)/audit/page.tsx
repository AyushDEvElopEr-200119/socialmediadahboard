import Link from "next/link";
import { checkPermission } from "@/lib/auth/session";
import { hasPermission, ROLE_LABELS } from "@/lib/auth/roles";
import { isElevated } from "@/lib/auth/token";
import { dataSource } from "@/lib/data/source";
import type { ActorKind } from "@/lib/data/types";
import { describeError } from "@/lib/api/problem";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Icon } from "@/components/icons";
import { ErrorNotice, NoAccess } from "@/components/notices";
import { VerifyChainButton } from "./verify-button";

export const metadata = { title: "Audit log" };

const ACTOR_KINDS: ActorKind[] = ["admin", "user", "system"];

const ACTOR_STYLE: Record<ActorKind, string> = {
  admin: "bg-lavender text-canvas",
  user: "bg-sky-soft text-sky",
  system: "bg-surface-3 text-ink-2",
};

function short(id: string) {
  return id.length > 12 ? `${id.slice(0, 8)}…` : id;
}

export default async function AuditPage({ searchParams }: PageProps<"/audit">) {
  const access = await checkPermission("audit.view");
  if (!access.ok) return <NoAccess />;
  const { session } = access;

  const sp = await searchParams;
  const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
  const action = str(sp.action);
  const actorKind = ACTOR_KINDS.find((k) => k === sp.actor);
  const cursor = str(sp.cursor);

  const source = dataSource();
  let data;
  try {
    const [page, actions, chain] = await Promise.all([
      source.listAuditLogs({ cursor, limit: 25, action, actorKind }),
      source.auditActions(),
      source.auditChainStatus(),
    ]);
    data = { page, actions, chain };
  } catch (error) {
    const { message, requestId } = describeError(error);
    return (
      <>
        <PageHeader title="Audit log" />
        <ErrorNotice message={message} requestId={requestId} />
      </>
    );
  }
  const { page, actions, chain } = data;

  const canVerify = hasPermission(session.role, "audit.verify");
  const verifyBlocked = !canVerify ? "Super admin only" : !isElevated(session) ? "Request elevated access first" : undefined;

  const qs = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ action, actor: actorKind, ...extra })) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/audit?${s}` : "/audit";
  };

  return (
    <>
      <PageHeader title="Audit log" description="Append-only and hash-chained: each row stores the hash of the one before it, so any edit or deletion breaks the chain." />

      <section aria-label="Chain integrity" className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 ring-1 ${chain.ok ? "bg-teal-soft ring-teal/25" : "bg-critical/10 ring-critical/40"}`}>
        <div className="flex items-center gap-4">
          <span className={`grid size-12 place-items-center rounded-2xl ${chain.ok ? "bg-teal text-canvas" : "bg-critical text-canvas"}`}>
            <Icon name={chain.ok ? "shield" : "alert"} size={22} />
          </span>
          <p className="text-sm text-ink-2">
            <span className="mr-2 font-display text-lg font-bold text-ink">{chain.ok ? "Chain intact" : `Chain broken at #${chain.brokenAtSeq}`}</span>
            <br />
            {chain.checked.toLocaleString("en-IN")} entries checked · {formatDateTime(chain.verifiedAt)} IST ·{" "}
            {chain.source === "maintenance_job" ? "daily maintenance job" : "manual check"}
          </p>
        </div>
        <VerifyChainButton disabledReason={verifyBlocked} />
      </section>

      <form method="get" action="/audit" className="flex flex-wrap items-end gap-3" aria-label="Filter audit log">
        <label className="flex flex-col gap-1 text-xs text-ink-2">
          Action
          <select name="action" defaultValue={action ?? ""} className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink">
            <option value="">All actions</option>
            {actions.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink-2">
          Actor
          <select name="actor" defaultValue={actorKind ?? ""} className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink">
            <option value="">Anyone</option>
            {ACTOR_KINDS.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </label>
        <button className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-canvas hover:bg-ink/90">Apply</button>
        {(action || actorKind) && (
          <Link href="/audit" className="px-2 py-2 text-sm font-semibold text-coral underline-offset-4 hover:underline">Clear</Link>
        )}
      </form>

      <div className="overflow-x-auto rounded-3xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-[11px] uppercase tracking-wider text-ink-3">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">#</th>
              <th scope="col" className="px-4 py-2 font-medium">Time (IST)</th>
              <th scope="col" className="px-4 py-2 font-medium">Actor</th>
              <th scope="col" className="px-4 py-2 font-medium">Action</th>
              <th scope="col" className="px-4 py-2 font-medium">Target</th>
              <th scope="col" className="px-4 py-2 font-medium">Reason</th>
              <th scope="col" className="px-4 py-2 font-medium">Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {page.items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink-3">No entries match these filters.</td>
              </tr>
            )}
            {page.items.map((e) => (
              <tr key={e.id} className={e.actor.kind === "admin" ? "bg-lavender-soft/60" : "hover:bg-surface-2/60"}>
                <td className="tabular px-4 py-2 text-ink-3">{e.seq}</td>
                <td className="tabular whitespace-nowrap px-4 py-2 text-ink-2">{formatDateTime(e.at)}</td>
                <td className="whitespace-nowrap px-4 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ACTOR_STYLE[e.actor.kind]}`}>{e.actor.kind}</span>
                  <span className="ml-2 font-mono text-xs text-ink-3">
                    {e.actor.role ? ROLE_LABELS[e.actor.role] : short(e.actor.id)}
                  </span>
                </td>
                <td className="px-4 py-2 font-mono text-xs">{e.action}</td>
                <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-ink-2">
                  {e.target ? `${e.target.type}:${short(e.target.id)}` : "—"}
                </td>
                <td className="max-w-xs truncate px-4 py-2 text-ink-2" title={e.reason}>{e.reason ?? "—"}</td>
                <td className="px-4 py-2 font-mono text-xs text-ink-3" title={`hash ${e.hash}\nprev ${e.prevHash}`}>
                  {e.hash.slice(0, 10)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-ink-2">
        <p>Showing {page.items.length} entries, newest first.</p>
        <div className="flex gap-3">
          {cursor && <Link href={qs({})} className="rounded-full border border-line px-4 py-1.5 font-semibold hover:text-ink">← Newest</Link>}
          {page.nextCursor && <Link href={qs({ cursor: page.nextCursor })} className="rounded-full border border-line px-4 py-1.5 font-semibold hover:text-ink">Older →</Link>}
        </div>
      </div>
    </>
  );
}
