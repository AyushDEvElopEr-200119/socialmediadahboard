import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { ActionButton, Card, CardTitle, IconTile, Kpi, KpiRow, Pill, PreviewNote, slaState } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatDuration, formatPaise, formatPaiseCompact } from "@/lib/format";

export const metadata = { title: "Exceptions" };

const SLA_MIN = 60 * 4;

export default async function ExceptionsPage() {
  const res = await loadModule("exceptions", "exceptions");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const rows = [...data.rows].sort((a, b) => b.ageMin - a.ageMin);

  return (
    <>
      <PageHeader eyebrow="Commerce" title="Exceptions" description={item.summary}>
        <Pill tone="lime" icon="check">MVP 2 gate: zero unreconciled orders for 2 weeks</Pill>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Open exceptions" value={rows.length} icon="alert" tone="coral" />
          <Kpi label="Money at stake" value={formatPaiseCompact(rows.reduce((a, r) => a + r.amountPaise, 0))} icon="card" tone="amber" />
          <Kpi label="Over 4 h old" value={rows.filter((r) => r.ageMin >= SLA_MIN).length} icon="clock" tone="pink" />
          <Kpi label="Kinds" value={new Set(rows.map((r) => r.kind)).size} icon="split" tone="lavender" />
        </KpiRow>

        <Card>
          <CardTitle sub="Oldest first. Every action sends an Idempotency-Key, needs a reason and is audited.">Queue</CardTitle>
          <ul className="flex flex-col gap-3">
            {rows.map((e) => {
              const sla = slaState(e.ageMin, SLA_MIN);
              return (
                <li key={e.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-2/50 p-4 lg:flex-row lg:items-center">
                  <IconTile icon="alert" tone={sla === "critical" ? "critical" : "amber"} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {e.kind} <span className="font-normal text-ink-3">· {e.vertical}</span>
                    </p>
                    <p className="text-sm text-ink-2">{e.detail}</p>
                    <p className="mt-1 text-xs text-ink-3">
                      {e.provider} · booking <span className="font-mono">{e.bookingId}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                    <span className="flex items-center gap-2">
                      <span className="tabular font-display text-lg font-bold">{formatPaise(e.amountPaise)}</span>
                      <StatusBadge status={sla} label={`${formatDuration(e.ageMin * 60_000)} old`} />
                    </span>
                    <span className="flex gap-2">
                      <ActionButton needs="POST /v1/admin/bookings/:id/requery">Re-query provider</ActionButton>
                      <ActionButton needs="POST /v1/admin/bookings/:id/fail">Mark failed</ActionButton>
                      <ActionButton tone="coral" needs="POST /v1/admin/bookings/:id/refund">Refund</ActionButton>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
        <PreviewNote needs={MODULE_ROUTES.exceptions} />
      </div>
    </>
  );
}
