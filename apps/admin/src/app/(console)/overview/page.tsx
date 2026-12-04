import Link from "next/link";
import { checkPermission } from "@/lib/auth/session";
import { dataSource } from "@/lib/data/source";
import type { KpiRange, Kpis } from "@/lib/data/types";
import { describeError } from "@/lib/api/problem";
import { formatCompact, formatDelta, formatDuration, formatPaise, formatPaiseCompact, formatPercent } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatTile } from "@/components/stat-tile";
import { Funnel } from "@/components/funnel";
import { SegmentedBar } from "@/components/segmented-bar";
import { Ring } from "@/components/ring";
import { AttentionList } from "@/components/attention-list";
import { Icon, type IconName } from "@/components/icons";
import { ErrorNotice, NoAccess } from "@/components/notices";

export const metadata = { title: "Overview" };

const RANGES: { value: KpiRange; label: string; period: string }[] = [
  { value: "7d", label: "7 days", period: "week" },
  { value: "30d", label: "30 days", period: "30 days" },
  { value: "90d", label: "90 days", period: "90 days" },
];

/** Vertical colours: chart fill (validated series order) + matching UI tint for its icon tile. */
const VERTICAL_STYLE: Record<Kpis["verticals"][number]["key"], { icon: IconName; fill: string; swatch: string; tile: string }> = {
  events: { icon: "ticket", fill: "#f2522f", swatch: "bg-series-1", tile: "bg-coral-soft text-coral" },
  hotels: { icon: "bed", fill: "#14957b", swatch: "bg-series-2", tile: "bg-teal-soft text-teal" },
  flights: { icon: "plane", fill: "#7c68e6", swatch: "bg-series-3", tile: "bg-lavender-soft text-lavender" },
  bus: { icon: "bus", fill: "#8aa512", swatch: "bg-series-4", tile: "bg-lime-soft text-lime" },
};

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-line bg-surface p-6 ${className}`}>{children}</section>;
}

function CardTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="font-display text-xl font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

function Guardrail({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2.5 text-sm">
      <span className={`grid size-5 place-items-center rounded-md ${ok ? "bg-lime text-canvas" : "bg-critical text-canvas"}`}>
        <Icon name={ok ? "check" : "x"} size={13} strokeWidth={3} />
      </span>
      <span className={ok ? "text-ink" : "font-semibold text-critical"}>{children}</span>
      <span className="sr-only">{ok ? "(passing)" : "(failing)"}</span>
    </li>
  );
}

export default async function OverviewPage({ searchParams }: PageProps<"/overview">) {
  const access = await checkPermission("overview.view");
  if (!access.ok) return <NoAccess />;

  const raw = (await searchParams).range;
  const range = RANGES.find((r) => r.value === raw) ?? RANGES[0];

  let kpis: Kpis;
  try {
    kpis = await dataSource().getKpis(range.value);
  } catch (error) {
    const { message, requestId } = describeError(error);
    return (
      <>
        <PageHeader title="Overview" />
        <ErrorNotice message={message} requestId={requestId}>
          KPIs need the analytics store and GET /v1/admin/metrics/kpis.
        </ErrorNotice>
      </>
    );
  }

  const ns = kpis.northStar;
  const nsUp = ns.value >= ns.previous;
  const ai = kpis.aiClone;
  const gw = kpis.goodwill;
  const totalBookings = kpis.verticals.reduce((a, v) => a + v.bookings, 0);

  return (
    <>
      <PageHeader eyebrow={`Mumbai launch cluster · last ${range.label}`} title="Overview">
        <nav aria-label="Time range" className="flex rounded-full border border-line bg-surface p-1 text-sm">
          {RANGES.map((r) => (
            <Link
              key={r.value}
              href={`/overview?range=${r.value}`}
              aria-current={r.value === range.value ? "true" : undefined}
              className={`rounded-full px-4 py-1.5 font-semibold ${r.value === range.value ? "bg-ink text-canvas" : "text-ink-2 hover:text-ink"}`}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section aria-labelledby="ns" className="relative overflow-hidden rounded-3xl bg-coral-soft p-7 ring-1 ring-coral/25 xl:col-span-5">
          <p id="ns" className="text-xs font-bold uppercase tracking-wider text-coral">North star</p>
          <p className="mt-1 font-display text-2xl font-bold">Successful social plans</p>
          <div className="mt-5 flex flex-wrap items-end gap-4">
            <p className="font-display text-7xl font-extrabold leading-none tracking-tight">{formatCompact(ns.value)}</p>
            <span className={`mb-2 rounded-full px-3 py-1 text-sm font-bold ${nsUp ? "bg-teal-soft text-good" : "bg-critical/15 text-critical"}`}>
              <span aria-hidden>{nsUp ? "↑" : "↓"}</span> {formatDelta(ns.value, ns.previous)}
              <span className="font-normal text-ink-2"> vs previous {range.period}</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm text-ink-2">Group plans that reached a confirmed activity, booking or completed offline event.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
            {["Discover", "Plan", "Book", "Share"].map((s, i) => (
              <span key={s} className="inline-flex items-center gap-2 rounded-full bg-canvas/60 px-3 py-1.5 text-ink-2">
                {s}
                {i < 3 && <Icon name="chevron" size={12} className="text-ink-3" />}
              </span>
            ))}
          </div>
        </section>

        <section aria-labelledby="clone" className="rounded-3xl bg-lavender-soft p-7 ring-1 ring-lavender/25 xl:col-span-4">
          <div className="flex items-center justify-between">
            <p id="clone" className="text-xs font-bold uppercase tracking-wider text-lavender">AI clone · guardrails</p>
            <span className="grid size-9 place-items-center rounded-xl bg-lavender text-canvas">
              <Icon name="sparkles" size={18} />
            </span>
          </div>
          <p className="mt-3 font-display text-4xl font-extrabold tracking-tight">{formatCompact(ai.repliesSent)}</p>
          <p className="text-sm text-ink-2">replies sent by {formatCompact(ai.activeClones)} active clones</p>
          <ul className="mt-5 flex flex-col gap-2.5">
            <Guardrail ok={ai.labelledShare === 1}>{formatPercent(ai.labelledShare, 0)} of clone replies labelled “AI clone”</Guardrail>
            <Guardrail ok={ai.unapprovedBookings === 0}>{ai.unapprovedBookings} bookings or payments without the user&apos;s OK</Guardrail>
            <Guardrail ok={ai.datesMessagesByClone === 0}>{ai.datesMessagesByClone} clone messages in Dates</Guardrail>
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-canvas/50 p-3">
              <p className="font-display text-xl font-bold">{formatPercent(ai.plansApproved / ai.plansDrafted, 0)}</p>
              <p className="text-xs text-ink-2">drafted plans approved</p>
            </div>
            <div className="rounded-2xl bg-canvas/50 p-3">
              <p className="font-display text-xl font-bold">{formatCompact(ai.takeovers)}</p>
              <p className="text-xs text-ink-2">user takeovers</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="gw" className="flex flex-col rounded-3xl bg-lime-soft p-7 ring-1 ring-lime/20 xl:col-span-3">
          <p id="gw" className="text-xs font-bold uppercase tracking-wider text-lime">Goodwill economy</p>
          <div className="mt-4 flex justify-center">
            <Ring value={gw.medianScore} max={1000} label="Median Goodwill score" sublabel="median of 1000" />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-ink-2">Points issued</dt>
              <dd className="font-display text-lg font-bold text-lime">+{formatCompact(gw.pointsIssued)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-2">Deducted</dt>
              <dd className="font-display text-lg font-bold text-coral">−{formatCompact(gw.pointsDeducted)}</dd>
            </div>
          </dl>
          <Link href="/goodwill" className="mt-auto pt-4 text-sm font-semibold text-lime underline-offset-4 hover:underline">
            {gw.openAppeals} open appeals →
          </Link>
        </section>
      </div>

      <section aria-label="Key metrics" className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Weekly active sharers" metric={kpis.weeklyActiveSharers} format={formatCompact} period={range.period} />
        <StatTile label="D7 retention" metric={kpis.d7Retention} format={(n) => formatPercent(n)} period={range.period} />
        <StatTile label="Booking completion" metric={kpis.bookingCompletion} format={(n) => formatPercent(n)} period={range.period} />
        <StatTile label="Refund rate" metric={kpis.refundRate} format={(n) => formatPercent(n)} period={range.period} />
        <StatTile label="AI task success" metric={kpis.aiTaskSuccess} format={(n) => formatPercent(n, 0)} period={range.period} />
        <StatTile label="AI cost per completed task" metric={kpis.aiCostPerTaskPaise} format={(n) => formatPaise(Math.round(n))} period={range.period} />
        <StatTile label="Reports per 1k active users" metric={kpis.reportsPer1kActive} format={(n) => n.toFixed(1)} period={range.period} />
        <StatTile label="Median moderation time" metric={kpis.medianModerationMs} format={formatDuration} period={range.period} />
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardTitle action={<span className="text-sm text-ink-2">{formatCompact(totalBookings)} confirmed bookings</span>}>Bookings by vertical</CardTitle>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpis.verticals.map((v) => {
              const st = VERTICAL_STYLE[v.key];
              return (
                <div key={v.key} className="rounded-2xl bg-surface-2 p-4">
                  <span className={`grid size-11 place-items-center rounded-2xl ${st.tile}`}>
                    <Icon name={st.icon} size={20} />
                  </span>
                  <p className="mt-3 text-sm text-ink-2">{v.label}</p>
                  <p className="font-display text-2xl font-bold">{formatCompact(v.bookings)}</p>
                  <p className="text-xs text-ink-3">{formatPaiseCompact(v.gmvPaise)} GMV</p>
                </div>
              );
            })}
          </div>
          <div className="mt-6">
            <p className="mb-2 text-sm font-medium text-ink-2">Share of bookings</p>
            <SegmentedBar
              caption="Share of bookings by vertical"
              segments={kpis.verticals.map((v) => ({ key: v.key, label: v.label, value: v.bookings, fill: VERTICAL_STYLE[v.key].fill, swatch: VERTICAL_STYLE[v.key].swatch }))}
            />
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardTitle action={<span className="rounded-full bg-coral px-2.5 py-0.5 text-xs font-bold text-canvas">{kpis.attention.reduce((a, i) => a + i.count, 0)}</span>}>
            Needs attention
          </CardTitle>
          <AttentionList items={kpis.attention} />
          <p className="mt-3 flex items-center gap-1.5 px-3 text-xs text-ink-3">
            <Icon name="alert" size={12} className="text-critical" /> Oldest item is past its SLA · time shown is how long it has waited
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardTitle action={<span className="text-xs text-ink-3">% = conversion from previous step</span>}>Experience funnel</CardTitle>
          <Funnel stages={kpis.funnel} />
        </Card>

        <section aria-labelledby="dates" className="rounded-3xl bg-pink-soft p-6 ring-1 ring-pink/20 xl:col-span-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="dates" className="font-display text-xl font-bold tracking-tight">Dates safety</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-xs font-bold text-canvas">
              <Icon name="shield" size={13} /> {formatPercent(kpis.dates.verifiedShare, 0)} verified 18+
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            {[
              { k: "Matches", v: formatCompact(kpis.dates.matches) },
              { k: "Reports per 1k matches", v: kpis.dates.reportsPer1kMatches.toFixed(1) },
              { k: "Shared date plan with a friend", v: formatPercent(kpis.dates.safetyPlanShared, 0) },
              { k: "Safety check-ins completed", v: formatPercent(kpis.dates.checkInsCompleted, 0) },
            ].map((m) => (
              <div key={m.k} className="rounded-2xl bg-canvas/50 p-4">
                <dd className="font-display text-2xl font-bold">{m.v}</dd>
                <dt className="mt-0.5 text-xs text-ink-2">{m.k}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-ink-2">The AI clone never chats in Dates, which is checked in the AI clone guardrails above.</p>
        </section>
      </div>
    </>
  );
}
