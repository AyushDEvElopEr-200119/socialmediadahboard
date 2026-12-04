import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { Icon } from "@/components/icons";
import { ActionButton, Avatar, Card, Kpi, KpiRow, Pill, PreviewNote } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatCompact, formatPercent } from "@/lib/format";

export const metadata = { title: "Communities" };

export default async function CommunitiesPage() {
  const res = await loadModule("communities", "communities");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const rows = [...data.rows].sort((a, b) => b.members - a.members);

  return (
    <>
      <PageHeader eyebrow="Trust & Safety" title="Communities" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Communities" value={rows.length} icon="group" tone="coral" />
          <Kpi label="Members" value={formatCompact(rows.reduce((a, c) => a + c.members, 0))} icon="users" tone="lavender" />
          <Kpi label="Events (30 d)" value={rows.reduce((a, c) => a + c.events30d, 0)} icon="ticket" tone="lime" />
          <Kpi label="Open reports" value={rows.reduce((a, c) => a + c.openReports, 0)} icon="flag" tone="amber" />
        </KpiRow>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map((c) => (
            <Card key={c.id}>
              <div className="flex items-start gap-3">
                <Avatar name={c.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-bold leading-tight">{c.name}</h3>
                  <p className="mt-1 flex flex-wrap gap-1.5">
                    {c.privacy === "private" ? <Pill tone="lavender" icon="lock">Private</Pill> : <Pill tone="teal" icon="users">Public</Pill>}
                    {c.openReports > 0 && <Pill tone="coral" icon="flag">{c.openReports} report{c.openReports > 1 ? "s" : ""}</Pill>}
                  </p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[
                  ["Members", formatCompact(c.members)],
                  ["Mods", c.moderators],
                  ["Events 30 d", c.events30d],
                ].map(([k, v]) => (
                  <div key={k as string} className="rounded-2xl bg-surface-2 py-2.5">
                    <dt className="text-[11px] text-ink-3">{k}</dt>
                    <dd className="font-display text-lg font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex items-center justify-between">
                <span className="flex items-center gap-1 text-sm font-semibold text-lime">
                  <Icon name="activity" size={14} /> +{formatPercent(c.growth, 0)} this month
                </span>
                <ActionButton needs="POST /v1/admin/communities/:id/moderators">Moderators</ActionButton>
              </div>
            </Card>
          ))}
        </div>
        <PreviewNote needs={MODULE_ROUTES.communities} />
      </div>
    </>
  );
}
