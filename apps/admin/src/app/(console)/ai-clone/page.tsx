import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { ActionButton, Avatar, Card, CardTitle, Grid, Kpi, KpiRow, Meter, Pill, PreviewNote } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatAgo, formatCompact, formatPercent } from "@/lib/format";

export const metadata = { title: "AI clone oversight" };

export default async function AiClonePage() {
  const res = await loadModule("ai-clone", "aiClone");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const bypassed = data.askFirst.reduce((a, r) => a + r.bypassed, 0);

  return (
    <>
      <PageHeader eyebrow="AI" title="AI clone oversight" description={item.summary}>
        <Pill tone="lavender" icon="sparkles">Replies always labelled “AI clone”</Pill>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Active clones" value={formatCompact(data.activeClones)} icon="sparkles" tone="lavender" />
          <Kpi label="Replies sent (7 d)" value={formatCompact(data.repliesSent)} icon="bolt" tone="coral" hint={`${formatPercent(data.labelledShare, 0)} labelled`} />
          <Kpi label="Takeovers" value={formatCompact(data.takeovers)} icon="users" tone="teal" hint="User stepped in mid-chat" />
          <Kpi label="“Asks me first” bypassed" value={bypassed} icon="lock" tone={bypassed === 0 ? "lime" : "critical"} hint="Must always be 0" />
        </KpiRow>

        <Grid>
          <Card tone="lavender" className="xl:col-span-6">
            <CardTitle sub="Share of clone owners who turned each on">Does on its own</CardTitle>
            <ul className="flex flex-col gap-4">
              {data.autoActions.map((a) => (
                <li key={a.action}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span>{a.action}</span>
                    <span className="tabular font-semibold">{formatPercent(a.enabledShare, 0)}</span>
                  </div>
                  <Meter value={a.enabledShare} tone="lavender" label={a.action} />
                </li>
              ))}
            </ul>
          </Card>
          <Card className="xl:col-span-6">
            <CardTitle sub="The clone drafts; the user approves">Asks me first</CardTitle>
            <ul className="flex flex-col gap-3">
              {data.askFirst.map((a) => (
                <li key={a.action} className="rounded-2xl bg-surface-2 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{a.action}</span>
                    {a.bypassed === 0 ? <StatusBadge status="good" label="0 bypassed" /> : <StatusBadge status="critical" label={`${a.bypassed} bypassed`} />}
                  </div>
                  <p className="mt-1 text-sm text-ink-2">
                    {formatCompact(a.requests)} requests · {formatPercent(a.approved / a.requests, 0)} approved by the user
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </Grid>

        <Card>
          <CardTitle sub="Users marked a clone reply as off. Only the flagged message is shared with us.">Flagged replies</CardTitle>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.flagged.map((f) => (
              <li key={f.id} className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2/50 p-4">
                <Avatar name={f.user} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">@{f.user} <span className="font-normal text-ink-3">· {f.chat}</span></p>
                  <p className="mt-0.5 text-sm text-ink-2">{f.reason}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-ink-3">{formatAgo(f.minutesAgo)}</span>
                    <ActionButton needs="POST /v1/admin/ai/clone/flags/:id/review">Review</ActionButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <PreviewNote needs={MODULE_ROUTES.aiClone} />
      </div>
    </>
  );
}
