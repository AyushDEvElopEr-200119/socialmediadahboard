import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { ActionButton, Card, CardTitle, FilterChips, Kpi, KpiRow, Pill, PreviewNote, SeverityPill, slaState } from "@/components/ui";
import { MODULE_ROUTES, type Severity } from "@/lib/data/modules";
import { formatDuration } from "@/lib/format";

export const metadata = { title: "Moderation queue" };

const ORDER: Severity[] = ["critical", "high", "medium", "low"];

export default async function ModerationPage({ searchParams }: PageProps<"/moderation">) {
  const res = await loadModule("moderation", "moderation");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const sev = (await searchParams).severity;
  const active = typeof sev === "string" && ORDER.includes(sev as Severity) ? (sev as Severity) : undefined;
  const sorted = [...data.reports].sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity) || b.ageMin / b.slaMin - a.ageMin / a.slaMin);
  const rows = active ? sorted.filter((r) => r.severity === active) : sorted;
  const breached = data.reports.filter((r) => r.ageMin >= r.slaMin).length;

  return (
    <>
      <PageHeader eyebrow="Trust & Safety" title="Moderation queue" description={item.summary}>
        <Pill tone="lavender" icon="lock">DMs are end-to-end encrypted: only content a user reports is shown</Pill>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Open reports" value={data.reports.length} icon="flag" tone="coral" />
          <Kpi label="Critical" value={data.reports.filter((r) => r.severity === "critical").length} icon="alert" tone="pink" hint="15 min SLA" />
          <Kpi label="SLA breached" value={breached} icon="clock" tone="amber" />
          <Kpi label="In review" value={data.reports.filter((r) => r.status === "in_review").length} icon="users" tone="teal" />
        </KpiRow>

        <Card>
          <CardTitle
            sub="Most severe first, then closest to SLA"
            action={
              <FilterChips
                base="/moderation"
                param="severity"
                active={active ?? ""}
                options={[{ value: "", label: "All", count: data.reports.length }, ...ORDER.map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1), count: data.reports.filter((r) => r.severity === s).length }))]}
              />
            }
          >
            Reports
          </CardTitle>
          <ul className="flex flex-col gap-3">
            {rows.length === 0 && (
              <li className="py-10 text-center text-sm text-ink-3">Queue is clear.</li>
            )}
            {rows.map((r) => {
              const sla = slaState(r.ageMin, r.slaMin);
              return (
                <li key={r.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-2/50 p-4 lg:flex-row lg:items-center">
                  <div className="flex shrink-0 flex-col gap-1.5 lg:w-36">
                    <SeverityPill severity={r.severity} />
                    <span className="text-xs text-ink-3">{r.surface}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{r.reason}</p>
                    <p className="text-sm text-ink-2">{r.preview}</p>
                    <p className="mt-1 text-xs text-ink-3">
                      Reported by @{r.reporter} · against @{r.target} · <span className="font-mono">{r.id}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                    <span className="flex items-center gap-2">
                      {r.status === "in_review" && <Pill tone="teal" icon="users">In review</Pill>}
                      <StatusBadge status={sla} label={sla === "critical" ? `Breached · ${formatDuration(r.ageMin * 60_000)}` : `${formatDuration((r.slaMin - r.ageMin) * 60_000)} left`} />
                    </span>
                    <span className="flex gap-2">
                      <ActionButton needs="POST /v1/admin/reports/:id/actions">Dismiss</ActionButton>
                      <ActionButton needs="POST /v1/admin/reports/:id/actions">Warn</ActionButton>
                      <ActionButton tone="coral" needs="POST /v1/admin/reports/:id/actions">Remove</ActionButton>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
        <PreviewNote needs={MODULE_ROUTES.moderation} />
      </div>
    </>
  );
}
