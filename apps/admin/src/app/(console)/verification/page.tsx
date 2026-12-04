import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { SegmentedBar } from "@/components/segmented-bar";
import { StatusBadge } from "@/components/status";
import { Card, CardTitle, Grid, IconTile, Kpi, KpiRow, Meter, Pill, PreviewNote, Table, Td, Th } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatAgo, formatCompact, formatPercent } from "@/lib/format";

export const metadata = { title: "Verification" };

const TIER_FILL = [
  { fill: "#f2522f", swatch: "bg-series-1" },
  { fill: "#14957b", swatch: "bg-series-2" },
  { fill: "#7c68e6", swatch: "bg-series-3" },
  { fill: "#8aa512", swatch: "bg-series-4" },
];

const RESULT = {
  verified: <StatusBadge status="good" label="Verified" />,
  failed: <StatusBadge status="critical" label="Failed" />,
  expired: <StatusBadge status="warning" label="Expired" />,
};

export default async function VerificationPage() {
  const res = await loadModule("verification", "verification");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const total = data.tierMix.reduce((a, t) => a + t.count, 0);
  const gate = data.successRate >= 0.9;

  return (
    <>
      <PageHeader eyebrow="People" title="Verification" description={item.summary}>
        <Pill tone="teal" icon="shield">Attestations only · no Aadhaar numbers, no vault access</Pill>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Success rate (30 d)" value={formatPercent(data.successRate)} icon="check" tone={gate ? "teal" : "coral"} hint={gate ? "Above the 90% MVP 1 gate" : "Below the 90% MVP 1 gate"} />
          <Kpi label="Verified 18+ (T1+)" value={formatCompact(total - data.tierMix[0]!.count)} icon="shield" tone="lavender" />
          <Kpi label="Duplicate flags" value={data.duplicates.length} icon="alert" tone="amber" hint="Same credential, another account" />
          <Kpi label="Attempts (30 d)" value={formatCompact(data.methods.reduce((a, m) => a + m.attempts, 0))} icon="activity" tone="sky" />
        </KpiRow>

        <Grid>
          <Card className="xl:col-span-7">
            <CardTitle sub={`${total.toLocaleString("en-IN")} accounts`}>Trust tiers</CardTitle>
            <SegmentedBar caption="Accounts by trust tier" segments={data.tierMix.map((t, i) => ({ key: t.tier, label: `${t.tier} · ${t.label}`, value: t.count, ...TIER_FILL[i]! }))} />
          </Card>
          <Card className="xl:col-span-5">
            <CardTitle sub="Success rate by method">Methods</CardTitle>
            <ul className="flex flex-col gap-4">
              {data.methods.map((m) => (
                <li key={m.method}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium">{m.method}</span>
                    <span className="tabular text-ink-2">
                      {formatPercent(m.successRate)} <span className="text-ink-3">· {formatCompact(m.attempts)}</span>
                    </span>
                  </div>
                  <Meter value={m.successRate} tone={m.successRate >= 0.9 ? "teal" : "amber"} label={`${m.method} success`} />
                </li>
              ))}
            </ul>
          </Card>
        </Grid>

        <Grid>
          <Card className="xl:col-span-7">
            <CardTitle sub="Result and reason only">Recent attempts</CardTitle>
            <Table caption="Recent verification attempts">
              <thead>
                <tr>
                  <Th>User</Th>
                  <Th>Method</Th>
                  <Th>Result</Th>
                  <Th>Detail</Th>
                  <Th>When</Th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r) => (
                  <tr key={r.id}>
                    <Td className="font-medium">@{r.user}</Td>
                    <Td muted>{r.method}</Td>
                    <Td>{RESULT[r.result]}</Td>
                    <Td muted>{r.detail}</Td>
                    <Td muted>{formatAgo(r.minutesAgo)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card tone="amber" className="xl:col-span-5">
            <CardTitle sub="One verified identity, one account">Duplicate credentials</CardTitle>
            <ul className="flex flex-col gap-3">
              {data.duplicates.map((d) => (
                <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-canvas/40 p-3">
                  <IconTile icon="alert" tone="amber" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold">{d.matchedAccounts} accounts share one {d.method} credential</p>
                    <p className="text-xs text-ink-2">{d.action} · {formatAgo(d.minutesAgo)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Grid>
        <PreviewNote needs={MODULE_ROUTES.verification} />
      </div>
    </>
  );
}
