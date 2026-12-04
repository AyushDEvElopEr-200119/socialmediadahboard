import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { SegmentedBar } from "@/components/segmented-bar";
import { Card, CardTitle, Grid, Kpi, KpiRow, PreviewNote, Table, Td, Th } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatCompact, formatDuration, formatPaise, formatPaiseCompact, formatPercent } from "@/lib/format";

export const metadata = { title: "AI usage & cost" };

const FILLS = [
  { fill: "#f2522f", swatch: "bg-series-1" },
  { fill: "#14957b", swatch: "bg-series-2" },
  { fill: "#7c68e6", swatch: "bg-series-3" },
];

export default async function AiUsagePage() {
  const res = await loadModule("ai", "ai");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const requests = data.tasks.reduce((a, t) => a + t.requests, 0);
  const cost = data.tasks.reduce((a, t) => a + t.costPaise, 0);
  const planner = data.tasks[0]!;

  return (
    <>
      <PageHeader eyebrow="AI" title="AI usage & cost" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Requests (30 d)" value={formatCompact(requests)} icon="bolt" tone="coral" />
          <Kpi label="Cost (30 d)" value={formatPaiseCompact(cost)} icon="card" tone="lime" hint={`${formatPaise(Math.round(cost / requests))} per request`} />
          <Kpi label="Planner p95" value={formatDuration(planner.p95ms)} icon="clock" tone={planner.p95ms <= 4000 ? "teal" : "amber"} hint="Target ≤ 4 s" />
          <Kpi label="Blocked by consent" value={formatCompact(data.tasks.reduce((a, t) => a + t.consentDenied, 0))} icon="lock" tone="lavender" hint="Calls refused: purpose not granted" />
        </KpiRow>

        <Grid>
          <Card className="xl:col-span-8">
            <CardTitle sub="Cost per task and per successful result">By task</CardTitle>
            <Table caption="AI usage by task">
              <thead>
                <tr>
                  <Th>Task</Th>
                  <Th right>Requests</Th>
                  <Th right>Cost</Th>
                  <Th right>Per success</Th>
                  <Th right>p95</Th>
                  <Th right>Success</Th>
                  <Th right>Consent denied</Th>
                </tr>
              </thead>
              <tbody>
                {data.tasks.map((t) => (
                  <tr key={t.task}>
                    <Td className="font-semibold">{t.task}</Td>
                    <Td right className="tabular">{formatCompact(t.requests)}</Td>
                    <Td right className="tabular">{formatPaiseCompact(t.costPaise)}</Td>
                    <Td right className="tabular">{formatPaise(Math.round(t.costPaise / (t.requests * t.success)))}</Td>
                    <Td right className="tabular">{formatDuration(t.p95ms)}</Td>
                    <Td right>
                      <StatusBadge status={t.success >= 0.9 ? "good" : t.success >= 0.8 ? "warning" : "critical"} label={formatPercent(t.success, 0)} />
                    </Td>
                    <Td right className="tabular text-ink-2">{t.consentDenied.toLocaleString("en-IN")}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card className="xl:col-span-4">
            <CardTitle sub="Share of requests · all zero-retention or in-India">Models</CardTitle>
            <SegmentedBar sharesOnly caption="Requests by model" segments={data.models.map((m, i) => ({ key: m.name, label: m.name, value: Math.round(m.share * 1000), ...FILLS[i]! }))} />
            <ul className="mt-4 flex flex-col gap-2 text-sm">
              {data.models.map((m) => (
                <li key={m.name} className="rounded-2xl bg-surface-2 px-3 py-2">
                  <span className="block font-medium">{m.name}</span>
                  <span className="block text-xs text-ink-3">{m.role}</span>
                </li>
              ))}
            </ul>
          </Card>
        </Grid>
        <PreviewNote needs={MODULE_ROUTES.ai} />
      </div>
    </>
  );
}
