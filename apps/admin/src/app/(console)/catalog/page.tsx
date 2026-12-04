import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { ActionButton, Card, IconTile, Kpi, KpiRow, PreviewNote } from "@/components/ui";
import type { IconName } from "@/components/icons";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatCompact, formatDuration, formatPercent } from "@/lib/format";

export const metadata = { title: "Catalog & providers" };

const ICON: Record<string, IconName> = { Flights: "plane", Hotels: "bed", Bus: "bus", Events: "ticket", Dining: "store" };
const HEALTH = {
  healthy: <StatusBadge status="good" label="Healthy" />,
  degraded: <StatusBadge status="warning" label="Degraded" />,
  down: <StatusBadge status="critical" label="Down" />,
};

export default async function CatalogPage() {
  const res = await loadModule("catalog", "catalog");
  if (!res.ok) return res.node;
  const { data, item } = res;

  return (
    <>
      <PageHeader eyebrow="Commerce" title="Catalog & providers" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Providers" value={data.rows.length} icon="store" tone="coral" />
          <Kpi label="Healthy" value={data.rows.filter((p) => p.health === "healthy").length} icon="check" tone="teal" />
          <Kpi label="Degraded or down" value={data.rows.filter((p) => p.health !== "healthy").length} icon="alert" tone="amber" />
          <Kpi label="Live listings" value={formatCompact(data.rows.reduce((a, p) => a + p.listings, 0))} icon="ticket" tone="lavender" />
        </KpiRow>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {data.rows.map((p) => (
            <Card key={p.name}>
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-3">
                  <IconTile icon={ICON[p.vertical] ?? "store"} tone={p.health === "healthy" ? "teal" : p.health === "degraded" ? "amber" : "critical"} size="lg" />
                  <span>
                    <span className="block font-display text-lg font-bold">{p.name}</span>
                    <span className="block text-xs text-ink-3">{p.vertical}</span>
                  </span>
                </span>
                {HEALTH[p.health]}
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-2">
                {[
                  ["p95 latency", p.health === "down" ? "—" : formatDuration(p.p95ms)],
                  ["Confirm rate", p.health === "down" ? "—" : formatPercent(p.confirmRate)],
                  ["Listings", formatCompact(p.listings)],
                  ["Last refreshed", `${formatDuration(p.freshnessMin * 60_000)} ago`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-surface-2 px-3 py-2.5">
                    <dt className="text-[11px] text-ink-3">{k}</dt>
                    <dd className={`tabular font-display text-lg font-bold ${k === "Last refreshed" && p.freshnessMin > 15 ? "text-amber" : ""}`}>{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex justify-end gap-2">
                <ActionButton needs="POST /v1/admin/providers/:id/refresh">Refresh inventory</ActionButton>
                <ActionButton needs="POST /v1/admin/providers/:id/pause">Pause</ActionButton>
              </div>
            </Card>
          ))}
        </div>
        <PreviewNote needs={MODULE_ROUTES.catalog} />
      </div>
    </>
  );
}
