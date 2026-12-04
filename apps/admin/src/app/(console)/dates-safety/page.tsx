import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { Ring } from "@/components/ring";
import { ActionButton, Card, CardTitle, Grid, Kpi, KpiRow, Meter, Pill, PreviewNote, SeverityPill, Table, Td, Th } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatAgo, formatCompact, formatPercent } from "@/lib/format";

export const metadata = { title: "Dates safety" };

export default async function DatesSafetyPage() {
  const res = await loadModule("dates-safety", "datesSafety");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const adoption = [
    { label: "Shared a safety plan with a friend", value: data.safetyPlanShared, tone: "pink" as const },
    { label: "Checked in after the date", value: data.checkIns, tone: "teal" as const },
    { label: "Video call before meeting", value: data.videoCallBeforeMeet, tone: "lavender" as const },
  ];

  return (
    <>
      <PageHeader eyebrow="Trust & Safety" title="Dates safety" description={item.summary}>
        <Pill tone="pink" icon="heart">18+ verified only</Pill>
        <Pill tone="lavender" icon="sparkles">AI clone never chats in Dates</Pill>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Matches this week" value={formatCompact(data.matches)} icon="heart" tone="pink" />
          <Kpi label="Profiles 18+ verified" value={formatPercent(data.verifiedShare, 0)} icon="shield" tone="teal" hint="Required to enter Dates" />
          <Kpi label="Open reports" value={data.reports.length} icon="flag" tone="coral" />
          <Kpi label="Clone messages in Dates" value="0" icon="sparkles" tone="lavender" hint="Blocked by policy" />
        </KpiRow>

        <Grid>
          <Card tone="pink" className="xl:col-span-5">
            <CardTitle sub="Share of first dates this week">Safety tools</CardTitle>
            <div className="flex items-center gap-6">
              <Ring value={Math.round(data.checkIns * 100)} max={100} label="Check-ins" sublabel="checked in" color="#ff8fa3" />
              <ul className="flex flex-1 flex-col gap-4">
                {adoption.map((a) => (
                  <li key={a.label}>
                    <div className="mb-1.5 flex justify-between gap-2 text-sm">
                      <span>{a.label}</span>
                      <span className="tabular font-semibold">{formatPercent(a.value, 0)}</span>
                    </div>
                    <Meter value={a.value} tone={a.tone} label={a.label} />
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card className="xl:col-span-7">
            <CardTitle sub="Date reports jump the moderation queue">Reports</CardTitle>
            <Table caption="Dates reports">
              <thead>
                <tr>
                  <Th>Reason</Th>
                  <Th>Severity</Th>
                  <Th>Reported</Th>
                  <Th>When</Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {data.reports.map((r) => (
                  <tr key={r.id}>
                    <Td>
                      <span className="block font-medium">{r.reason}</span>
                      <span className="block text-xs text-ink-3">by @{r.reporter}</span>
                    </Td>
                    <Td><SeverityPill severity={r.severity} /></Td>
                    <Td muted>@{r.reported}</Td>
                    <Td muted>{formatAgo(r.ageMin)}</Td>
                    <Td right><ActionButton tone="pink" needs="POST /v1/admin/reports/:id/actions">Pause profile</ActionButton></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </Grid>
        <PreviewNote needs={MODULE_ROUTES.datesSafety} />
      </div>
    </>
  );
}
