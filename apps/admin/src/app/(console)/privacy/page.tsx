import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { ActionButton, Card, CardTitle, FilterChips, Grid, Kpi, KpiRow, Meter, Pill, PreviewNote, Table, Td, Th, slaState, EmptyRow, type Tone } from "@/components/ui";
import type { IconName } from "@/components/icons";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatDuration, formatPercent } from "@/lib/format";

export const metadata = { title: "DPDP rights" };

const TYPE: Record<string, { label: string; tone: Tone; icon: IconName; sla: string }> = {
  export: { label: "Data export", tone: "sky", icon: "scroll", sla: "72 h" },
  deletion: { label: "Deletion", tone: "coral", icon: "x", sla: "30 d" },
  withdrawal: { label: "Consent withdrawal", tone: "lavender", icon: "lock", sla: "24 h" },
  grievance: { label: "Grievance", tone: "amber", icon: "scale", sla: "24 h ack" },
};

export default async function PrivacyPage({ searchParams }: PageProps<"/privacy">) {
  const res = await loadModule("privacy", "privacy");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const t = (await searchParams).type;
  const active = typeof t === "string" && t in TYPE ? t : undefined;
  const rows = [...(active ? data.requests.filter((r) => r.type === active) : data.requests)].sort((a, b) => b.receivedH / b.slaH - a.receivedH / a.slaH);
  const breached = data.requests.filter((r) => r.receivedH >= r.slaH).length;

  return (
    <>
      <PageHeader eyebrow="Privacy" title="DPDP rights" description={item.summary}>
        {breached === 0 ? <StatusBadge status="good" label="All within SLA" /> : <StatusBadge status="critical" label={`${breached} past SLA`} />}
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          {Object.entries(TYPE).map(([k, m]) => (
            <Kpi key={k} label={m.label} value={data.requests.filter((r) => r.type === k).length} icon={m.icon} tone={m.tone} hint={`SLA ${m.sla}`} />
          ))}
        </KpiRow>

        <Grid>
          <Card className="xl:col-span-8">
            <CardTitle
              sub="Closest to SLA first"
              action={
                <FilterChips
                  base="/privacy"
                  param="type"
                  active={active ?? ""}
                  options={[{ value: "", label: "All", count: data.requests.length }, ...Object.entries(TYPE).map(([k, m]) => ({ value: k, label: m.label, count: data.requests.filter((r) => r.type === k).length }))]}
                />
              }
            >
              Requests
            </CardTitle>
            <Table caption="Rights requests">
              <thead>
                <tr>
                  <Th>Request</Th>
                  <Th>User</Th>
                  <Th>Status</Th>
                  <Th>SLA</Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <EmptyRow cols={5}>No requests of this type.</EmptyRow>}
                {rows.map((r) => {
                  const m = TYPE[r.type]!;
                  const sla = slaState(r.receivedH, r.slaH);
                  const left = r.slaH - r.receivedH;
                  return (
                    <tr key={r.id}>
                      <Td>
                        <Pill tone={m.tone} icon={m.icon}>{m.label}</Pill>
                        <span className="mt-1 block font-mono text-[11px] text-ink-3">{r.id}</span>
                      </Td>
                      <Td muted>@{r.user}</Td>
                      <Td muted>{r.status}</Td>
                      <Td>
                        <StatusBadge status={sla} label={left <= 0 ? `Breached ${formatDuration(-left * 3_600_000)} ago` : `${formatDuration(left * 3_600_000)} left`} />
                      </Td>
                      <Td right>
                        {r.type === "grievance" ? (
                          <ActionButton tone="amber" needs="POST /v1/admin/grievances/:id/respond">Respond</ActionButton>
                        ) : (
                          <ActionButton needs="GET /v1/admin/privacy/requests/:id">Details</ActionButton>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Card>
          <Card className="xl:col-span-4">
            <CardTitle sub="Opt-in rate across active users">Consent purposes</CardTitle>
            <ul className="flex flex-col gap-3">
              {data.purposes.map((p) => (
                <li key={p.purpose}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-mono text-xs">{p.purpose}</span>
                    <span className="tabular text-ink-2">{formatPercent(p.optIn, 0)}</span>
                  </div>
                  <Meter value={p.optIn} tone="teal" label={`${p.purpose} opt-in`} />
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-ink-3">account and safety are required to use the app; every other purpose is optional and can be withdrawn.</p>
          </Card>
        </Grid>
        <PreviewNote needs={MODULE_ROUTES.privacy} />
      </div>
    </>
  );
}
