import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { Icon } from "@/components/icons";
import { ActionButton, Card, Kpi, KpiRow, Meter, Pill, PreviewNote } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatPaise, formatPaiseCompact } from "@/lib/format";

export const metadata = { title: "Group trips & splits" };

const STATUS = {
  collecting: <Pill tone="amber" icon="clock">Collecting shares</Pill>,
  booked: <Pill tone="teal" icon="check">Booked</Pill>,
  hold_expired: <Pill tone="critical" icon="x">Hold expired</Pill>,
};

export default async function TripsPage() {
  const res = await loadModule("trips", "trips");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const collecting = data.rows.filter((t) => t.status === "collecting");

  return (
    <>
      <PageHeader eyebrow="Commerce" title="Group trips & splits" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Trip carts" value={data.rows.length} icon="plane" tone="sky" />
          <Kpi label="Collecting shares" value={collecting.length} icon="split" tone="amber" />
          <Kpi label="Holds expired" value={data.rows.filter((t) => t.status === "hold_expired").length} icon="clock" tone="coral" hint="Seats and rooms released" />
          <Kpi label="Cart value" value={formatPaiseCompact(data.rows.reduce((a, t) => a + t.totalPaise, 0))} icon="card" tone="lime" />
        </KpiRow>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {data.rows.map((t) => {
            const share = Math.round(t.totalPaise / t.members);
            return (
              <Card key={t.id} tone={t.status === "collecting" ? "lavender" : undefined}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold">{t.name}</h3>
                    <p className="text-xs text-ink-3">Organised by @{t.organiser} · <span className="font-mono">{t.id}</span></p>
                  </div>
                  {STATUS[t.status]}
                </div>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {t.items.map((i) => (
                    <li key={i} className="rounded-full bg-canvas/40 px-3 py-1 text-xs text-ink-2">{i}</li>
                  ))}
                </ul>
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span><span className="font-bold">{t.paid}</span> of {t.members} paid their share</span>
                    <span className="tabular text-ink-2">{formatPaise(share)} each</span>
                  </div>
                  <Meter value={t.paid / t.members} tone={t.paid === t.members ? "teal" : "lavender"} label={`${t.name} paid`} />
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm">
                    <Icon name="card" size={15} className="text-ink-3" />
                    <span className="tabular font-semibold">{formatPaise(t.totalPaise)}</span>
                  </span>
                  {t.status === "collecting" ? (
                    <StatusBadge status={t.holdMinutesLeft <= 15 ? "warning" : "good"} label={`Hold ends in ${t.holdMinutesLeft} min`} />
                  ) : t.status === "hold_expired" ? (
                    <ActionButton needs="POST /v1/admin/trips/:id/release">Release & refund paid</ActionButton>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
        <PreviewNote needs={MODULE_ROUTES.trips} />
      </div>
    </>
  );
}
