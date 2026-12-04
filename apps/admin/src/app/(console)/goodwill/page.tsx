import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { SegmentedBar } from "@/components/segmented-bar";
import { ActionButton, Card, CardTitle, Grid, Kpi, KpiRow, Pill, PreviewNote, Table, Td, Th } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatAgo, formatCompact } from "@/lib/format";

export const metadata = { title: "Goodwill" };

const FILLS = [
  { fill: "#f2522f", swatch: "bg-series-1" },
  { fill: "#14957b", swatch: "bg-series-2" },
  { fill: "#7c68e6", swatch: "bg-series-3" },
  { fill: "#8aa512", swatch: "bg-series-4" },
];

export default async function GoodwillPage() {
  const res = await loadModule("goodwill", "goodwill");
  if (!res.ok) return res.node;
  const { data, item } = res;

  return (
    <>
      <PageHeader eyebrow="Community" title="Goodwill" description={item.summary}>
        <Pill tone="lime" icon="leaf">Every change is listed to the user and appealable</Pill>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Points issued (30 d)" value={formatCompact(data.issued)} icon="leaf" tone="lime" />
          <Kpi label="Points deducted" value={formatCompact(data.deducted)} icon="x" tone="coral" />
          <Kpi label="Open appeals" value={data.openAppeals} icon="scale" tone="lavender" />
          <Kpi label="Net" value={`+${formatCompact(data.issued - data.deducted)}`} icon="activity" tone="teal" />
        </KpiRow>

        <Grid>
          <Card tone="lime" className="xl:col-span-5">
            <CardTitle sub="Points per action">Rules</CardTitle>
            <ul className="flex flex-col gap-2">
              {data.rules.map((r) => (
                <li key={r.action} className="flex items-center justify-between rounded-2xl bg-canvas/40 px-4 py-2.5 text-sm">
                  <span>{r.action}</span>
                  <span className={`tabular font-display text-base font-bold ${r.points >= 0 ? "text-lime" : "text-coral"}`}>
                    {r.points > 0 ? `+${r.points}` : `−${Math.abs(r.points)}`}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-end">
              <ActionButton needs="PUT /v1/admin/goodwill/rules">Edit rules</ActionButton>
            </div>
          </Card>
          <div className="flex flex-col gap-5 xl:col-span-7">
            <Card>
              <CardTitle sub="Share of active users">Tiers</CardTitle>
              <SegmentedBar sharesOnly caption="Users by Goodwill tier" segments={data.tiers.map((t, i) => ({ key: t.tier, label: t.tier, value: Math.round(t.share * 1000), ...FILLS[i]! }))} />
            </Card>
            <Card>
              <CardTitle sub="Latest changes">Ledger</CardTitle>
              <Table caption="Goodwill ledger">
                <thead>
                  <tr>
                    <Th>User</Th>
                    <Th>Event</Th>
                    <Th right>Points</Th>
                    <Th>When</Th>
                    <Th>Appeal</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.ledger.map((l) => (
                    <tr key={l.id}>
                      <Td className="font-medium">@{l.user}</Td>
                      <Td muted>{l.event}</Td>
                      <Td right className={`tabular font-bold ${l.delta >= 0 ? "text-lime" : "text-coral"}`}>{l.delta > 0 ? `+${l.delta}` : `−${Math.abs(l.delta)}`}</Td>
                      <Td muted>{formatAgo(l.minutesAgo)}</Td>
                      <Td>{l.appealed ? <Pill tone="lavender" icon="scale">Appealed</Pill> : <span className="text-ink-3">—</span>}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          </div>
        </Grid>
        <PreviewNote needs={MODULE_ROUTES.goodwill} />
      </div>
    </>
  );
}
