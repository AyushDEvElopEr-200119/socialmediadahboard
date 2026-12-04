import { checkPermission } from "@/lib/auth/session";
import { dataSource } from "@/lib/data/source";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { Icon, type IconName } from "@/components/icons";
import { NoAccess } from "@/components/notices";

export const metadata = { title: "System health" };

function Gauge({ label, value, hint, icon, tint }: { label: string; value: number | null; hint: string; icon: IconName; tint: string }) {
  return (
    <div className="flex items-start gap-4 rounded-3xl border border-line bg-surface p-6">
      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tint}`}>
        <Icon name={icon} size={20} />
      </span>
      <div>
        <p className="text-sm text-ink-2">{label}</p>
        <p className="font-display text-4xl font-bold tracking-tight">{value === null ? "—" : value.toLocaleString("en-IN")}</p>
        <p className="mt-1 text-xs text-ink-3">{value === null ? "Needs GET /v1/admin/metrics/system" : hint}</p>
      </div>
    </div>
  );
}

export default async function HealthPage() {
  const access = await checkPermission("health.view");
  if (!access.ok) return <NoAccess />;
  const health = await dataSource().getSystemHealth();
  const down = health.probes.filter((p) => !p.ok).length;

  return (
    <>
      <PageHeader eyebrow={`Checked ${formatDateTime(health.checkedAt)} IST`} title="System health" description="Detailed metrics, traces and alerts live in Grafana.">
        {down === 0 ? <StatusBadge status="good" label="All probes passing" /> : <StatusBadge status="critical" label={`${down} probe${down > 1 ? "s" : ""} failing`} />}
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section aria-labelledby="probes" className="rounded-3xl border border-line bg-surface p-6 xl:col-span-7">
          <h2 id="probes" className="mb-3 font-display text-xl font-bold">Probes</h2>
          <ul className="flex flex-col">
            {health.probes.map((p) => (
              <li key={p.name} className="flex items-center justify-between gap-4 rounded-2xl px-3 py-3 hover:bg-surface-2">
                <span className="flex items-center gap-3">
                  <span className={`grid size-10 place-items-center rounded-xl ${p.ok ? "bg-teal-soft text-teal" : "bg-critical/15 text-critical"}`}>
                    <Icon name="activity" size={17} />
                  </span>
                  <span className="text-sm font-medium">{p.name}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="tabular text-xs text-ink-3">{p.latencyMs === null ? p.detail : `${p.latencyMs} ms`}</span>
                  <StatusBadge status={p.ok ? "good" : "critical"} label={p.ok ? "Up" : "Down"} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-5 xl:col-span-5">
          <Gauge label="Outbox backlog" value={health.outboxBacklog} hint="Events not yet confirmed by RabbitMQ" icon="scroll" tint="bg-lavender-soft text-lavender" />
          <Gauge label="RabbitMQ queue depth" value={health.queueDepth} hint="Messages waiting across consumer queues" icon="bolt" tint="bg-amber-soft text-amber" />
        </div>
      </div>

      <section aria-labelledby="slos" className="rounded-3xl border border-line bg-surface p-6">
        <h2 id="slos" className="mb-3 font-display text-xl font-bold">Service level objectives</h2>
        {health.slos.length === 0 ? (
          <p className="py-4 text-sm text-ink-3">SLO data needs GET /v1/admin/metrics/system (Prometheus-backed).</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-ink-3">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Objective</th>
                <th scope="col" className="px-3 py-2 font-medium">Target</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Current</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {health.slos.map((s) => (
                <tr key={s.name}>
                  <td className="px-3 py-3 font-medium">{s.name}</td>
                  <td className="tabular px-3 py-3 text-ink-2">{s.target}</td>
                  <td className="tabular px-3 py-3 text-right font-display text-base font-bold">{s.current}</td>
                  <td className="px-3 py-3 text-right"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
