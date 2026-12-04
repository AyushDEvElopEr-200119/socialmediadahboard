import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { ActionButton, Card, CardTitle, FilterChips, IconTile, Kpi, KpiRow, Pill, PreviewNote, Table, Td, Th, EmptyRow, type Tone } from "@/components/ui";
import type { IconName } from "@/components/icons";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatAgo, formatPaise, formatPaiseCompact } from "@/lib/format";

export const metadata = { title: "Bookings" };

const VERTICAL: Record<string, { label: string; icon: IconName; tone: Tone }> = {
  flights: { label: "Flights", icon: "plane", tone: "sky" },
  hotels: { label: "Hotels", icon: "bed", tone: "teal" },
  bus: { label: "Bus", icon: "bus", tone: "amber" },
  events: { label: "Events", icon: "ticket", tone: "coral" },
};

const STATE: Record<string, { tone: Tone; icon: IconName; label: string }> = {
  confirmed: { tone: "teal", icon: "check", label: "Confirmed" },
  pending: { tone: "amber", icon: "clock", label: "Pending" },
  cancelled: { tone: "neutral", icon: "x", label: "Cancelled" },
  refund_pending: { tone: "lavender", icon: "clock", label: "Refund pending" },
  refunded: { tone: "neutral", icon: "check", label: "Refunded" },
  failed: { tone: "critical", icon: "x", label: "Failed" },
};

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  const res = await loadModule("bookings", "bookings");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const v = (await searchParams).vertical;
  const active = typeof v === "string" && v in VERTICAL ? v : undefined;
  const rows = active ? data.rows.filter((r) => r.vertical === active) : data.rows;
  const confirmed = data.rows.filter((r) => r.state === "confirmed");

  return (
    <>
      <PageHeader eyebrow="Commerce" title="Bookings" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Bookings shown" value={data.rows.length} icon="ticket" tone="coral" />
          <Kpi label="Confirmed value" value={formatPaiseCompact(confirmed.reduce((a, r) => a + r.amountPaise, 0))} icon="card" tone="lime" />
          <Kpi label="Pending" value={data.rows.filter((r) => r.state === "pending").length} icon="clock" tone="amber" hint="Watched by the exceptions queue" />
          <Kpi label="Refunds in flight" value={data.rows.filter((r) => r.state === "refund_pending").length} icon="split" tone="lavender" />
        </KpiRow>

        <Card>
          <CardTitle
            sub="State follows the booking state machine: initiated → pending → confirmed → …"
            action={
              <FilterChips
                base="/bookings"
                param="vertical"
                active={active ?? ""}
                options={[{ value: "", label: "All", count: data.rows.length }, ...Object.entries(VERTICAL).map(([k, m]) => ({ value: k, label: m.label, count: data.rows.filter((r) => r.vertical === k).length }))]}
              />
            }
          >
            Recent bookings
          </CardTitle>
          <Table caption="Bookings">
            <thead>
              <tr>
                <Th>Booking</Th>
                <Th>User</Th>
                <Th>Provider</Th>
                <Th right>Amount</Th>
                <Th>State</Th>
                <Th>When</Th>
                <Th><span className="sr-only">Actions</span></Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <EmptyRow cols={7}>No bookings for this vertical.</EmptyRow>}
              {rows.map((b) => {
                const vm = VERTICAL[b.vertical]!;
                const s = STATE[b.state] ?? STATE.pending!;
                return (
                  <tr key={b.id} className="hover:bg-surface-2/60">
                    <Td>
                      <span className="flex items-center gap-3">
                        <IconTile icon={vm.icon} tone={vm.tone} />
                        <span>
                          <span className="block font-semibold">{b.item}</span>
                          <span className="block font-mono text-[11px] text-ink-3">{b.id}</span>
                        </span>
                      </span>
                    </Td>
                    <Td muted>@{b.user}</Td>
                    <Td muted>{b.provider}</Td>
                    <Td right className="tabular font-semibold">{formatPaise(b.amountPaise)}</Td>
                    <Td><Pill tone={s.tone} icon={s.icon}>{s.label}</Pill></Td>
                    <Td muted>{formatAgo(b.minutesAgo)}</Td>
                    <Td right><ActionButton needs="GET /v1/admin/bookings/:id/timeline">Timeline</ActionButton></Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
        <PreviewNote needs={MODULE_ROUTES.bookings} />
      </div>
    </>
  );
}
