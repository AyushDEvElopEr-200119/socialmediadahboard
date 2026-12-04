import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { Icon } from "@/components/icons";
import { isElevated } from "@/lib/auth/token";
import { ActionButton, Card, CardTitle, Kpi, KpiRow, Meter, Pill, PreviewNote, Table, Td, Th } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatPercent } from "@/lib/format";

export const metadata = { title: "Feature flags" };

function EnvDot({ on, env }: { on: boolean; env: string }) {
  return on ? (
    <Pill tone="teal" icon="check">On<span className="sr-only"> in {env}</span></Pill>
  ) : (
    <Pill tone="neutral" icon="x">Off<span className="sr-only"> in {env}</span></Pill>
  );
}

export default async function FlagsPage() {
  const res = await loadModule("flags", "flags");
  if (!res.ok) return res.node;
  const { data, item, session } = res;
  const elevated = isElevated(session);

  return (
    <>
      <PageHeader eyebrow="Platform" title="Feature flags" description={item.summary}>
        {elevated ? <Pill tone="lavender" icon="key">Elevated · changes need the flags API</Pill> : <Pill tone="amber" icon="lock">Read-only until you elevate</Pill>}
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Flags" value={data.rows.length} icon="toggle" tone="coral" />
          <Kpi label="Fully on in prod" value={data.rows.filter((f) => f.prod === 1).length} icon="check" tone="teal" />
          <Kpi label="Rolling out" value={data.rows.filter((f) => f.prod > 0 && f.prod < 1).length} icon="activity" tone="lavender" />
          <Kpi label="Off in prod" value={data.rows.filter((f) => f.prod === 0).length} icon="x" tone="amber" />
        </KpiRow>

        <Card>
          <CardTitle sub="Every change needs an elevation and a reason, and is audited">Flags</CardTitle>
          <Table caption="Feature flags">
            <thead>
              <tr>
                <Th>Flag</Th>
                <Th>Dev</Th>
                <Th>Staging</Th>
                <Th>Production rollout</Th>
                <Th>Owner</Th>
                <Th><span className="sr-only">Actions</span></Th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((f) => (
                <tr key={f.key}>
                  <Td>
                    <span className="flex items-center gap-2 font-mono text-xs font-semibold"><Icon name="toggle" size={14} className="text-ink-3" />{f.key}</span>
                    <span className="mt-0.5 block text-xs text-ink-3">{f.description}</span>
                  </Td>
                  <Td><EnvDot on={f.dev} env="dev" /></Td>
                  <Td><EnvDot on={f.staging} env="staging" /></Td>
                  <Td className="w-56">
                    <span className="mb-1 block tabular text-sm font-semibold">{formatPercent(f.prod, 0)}</span>
                    <Meter value={f.prod} tone={f.prod === 1 ? "teal" : f.prod > 0 ? "lavender" : "coral"} label={`${f.key} production rollout`} />
                  </Td>
                  <Td muted>
                    {f.owner}
                    <span className="block text-xs text-ink-3">{f.updatedDaysAgo} d ago</span>
                  </Td>
                  <Td right><ActionButton tone={elevated ? "lavender" : "neutral"} needs="PUT /v1/admin/feature-flags/:key">Change</ActionButton></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <PreviewNote needs={MODULE_ROUTES.flags} />
      </div>
    </>
  );
}
