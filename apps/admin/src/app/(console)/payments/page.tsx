import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { Card, CardTitle, Grid, Kpi, KpiRow, Pill, PreviewNote, Table, Td, Th, type Tone } from "@/components/ui";
import type { IconName } from "@/components/icons";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatAgo, formatPaise, formatPaiseCompact } from "@/lib/format";

export const metadata = { title: "Payments & ledger" };

const STATUS: Record<string, { tone: Tone; icon: IconName; label: string }> = {
  captured: { tone: "teal", icon: "check", label: "Captured" },
  failed: { tone: "critical", icon: "x", label: "Failed" },
  refunded: { tone: "lavender", icon: "split", label: "Refunded" },
  pending: { tone: "amber", icon: "clock", label: "Pending" },
};

export default async function PaymentsPage() {
  const res = await loadModule("payments", "payments");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const mismatched = data.recon.filter((r) => r.gatewayPaise !== r.providerPaise || r.gatewayPaise !== r.ledgerPaise).length;

  return (
    <>
      <PageHeader eyebrow="Commerce" title="Payments & ledger" description={item.summary}>
        {mismatched === 0 ? <StatusBadge status="good" label="Ledger reconciled 7 d" /> : <StatusBadge status="critical" label={`${mismatched} day${mismatched > 1 ? "s" : ""} unreconciled`} />}
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="GMV (30 d)" value={formatPaiseCompact(data.gmvPaise)} icon="card" tone="coral" />
          <Kpi label="Refunds" value={formatPaiseCompact(data.refundsPaise)} icon="split" tone="lavender" />
          <Kpi label="Goodwill credits redeemed" value={formatPaiseCompact(data.goodwillCreditsPaise)} icon="leaf" tone="lime" />
          <Kpi label="UPI withdrawals" value={formatPaiseCompact(data.upiWithdrawalsPaise)} icon="bolt" tone="teal" />
        </KpiRow>

        <Grid>
          <Card className="xl:col-span-7">
            <CardTitle sub="Gateway vs provider report vs our ledger, per day">Daily reconciliation</CardTitle>
            <Table caption="Daily reconciliation">
              <thead>
                <tr>
                  <Th>Day</Th>
                  <Th right>Gateway</Th>
                  <Th right>Provider</Th>
                  <Th right>Ledger</Th>
                  <Th>Result</Th>
                </tr>
              </thead>
              <tbody>
                {data.recon.map((r) => {
                  const ok = r.gatewayPaise === r.providerPaise && r.gatewayPaise === r.ledgerPaise;
                  return (
                    <tr key={r.date}>
                      <Td className="tabular font-medium">{r.date}</Td>
                      <Td right className="tabular">{formatPaise(r.gatewayPaise)}</Td>
                      <Td right className={`tabular ${ok ? "" : "font-bold text-critical"}`}>{formatPaise(r.providerPaise)}</Td>
                      <Td right className="tabular">{formatPaise(r.ledgerPaise)}</Td>
                      <Td>{ok ? <StatusBadge status="good" label="Matched" /> : <StatusBadge status="critical" label={`Off by ${formatPaise(Math.abs(r.gatewayPaise - r.providerPaise))}`} />}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Card>
          <Card className="xl:col-span-5">
            <CardTitle sub="Latest attempts">Payments</CardTitle>
            <ul className="flex flex-col gap-1">
              {data.attempts.map((p) => {
                const s = STATUS[p.status]!;
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:bg-surface-2">
                    <span>
                      <span className="block text-sm font-semibold">{p.method}</span>
                      <span className="block font-mono text-[11px] text-ink-3">{p.id} · {formatAgo(p.minutesAgo)}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="tabular font-semibold">{formatPaise(p.amountPaise)}</span>
                      <Pill tone={s.tone} icon={s.icon}>{s.label}</Pill>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </Grid>
        <PreviewNote needs={MODULE_ROUTES.payments} />
      </div>
    </>
  );
}
