import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { ActionButton, Avatar, Card, Kpi, KpiRow, Pill, PreviewNote } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";

export const metadata = { title: "Appeals" };

const STATUS = {
  awaiting_second_review: <Pill tone="lavender" icon="users">Needs 2nd reviewer</Pill>,
  open: <Pill tone="amber" icon="clock">Open</Pill>,
  upheld: <Pill tone="neutral" icon="check">Upheld</Pill>,
  overturned: <Pill tone="teal" icon="check">Overturned</Pill>,
};

export default async function AppealsPage() {
  const res = await loadModule("appeals", "appeals");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const pending = data.rows.filter((r) => r.status === "open" || r.status === "awaiting_second_review");
  const decided = data.rows.filter((r) => r.status === "upheld" || r.status === "overturned");

  return (
    <>
      <PageHeader eyebrow="Trust & Safety" title="Appeals" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Pending" value={pending.length} icon="scale" tone="coral" />
          <Kpi label="Need 2nd reviewer" value={data.rows.filter((r) => r.status === "awaiting_second_review").length} icon="users" tone="lavender" hint="Reviewer must differ from the first" />
          <Kpi label="Goodwill appeals" value={data.rows.filter((r) => r.kind === "goodwill").length} icon="leaf" tone="lime" />
          <Kpi label="Overturned" value={decided.filter((r) => r.status === "overturned").length + ` of ${decided.length}`} icon="check" tone="teal" hint="Decided this week" />
        </KpiRow>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {data.rows.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-3">
                  <Avatar name={a.user} size="sm" />
                  <span>
                    <span className="block font-semibold">@{a.user}</span>
                    <span className="block text-xs text-ink-3">{a.ageH} h ago · <span className="font-mono">{a.id}</span></span>
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1.5">
                  {a.kind === "goodwill" ? <Pill tone="lime" icon="leaf">Goodwill</Pill> : <Pill tone="coral" icon="flag">Moderation</Pill>}
                  {STATUS[a.status]}
                </span>
              </div>
              <dl className="mt-4 grid gap-3 text-sm">
                <div className="rounded-2xl bg-surface-2 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Original decision · {a.firstReviewer}</dt>
                  <dd className="mt-0.5">{a.decision}</dd>
                </div>
                <div className="rounded-2xl bg-surface-2 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">User says</dt>
                  <dd className="mt-0.5 text-ink-2">“{a.appealText}”</dd>
                </div>
              </dl>
              {(a.status === "open" || a.status === "awaiting_second_review") && (
                <div className="mt-4 flex justify-end gap-2">
                  <ActionButton needs="POST /v1/admin/appeals/:id/decision">Uphold</ActionButton>
                  <ActionButton tone="teal" needs="POST /v1/admin/appeals/:id/decision">Overturn</ActionButton>
                </div>
              )}
              {a.status === "upheld" && <div className="mt-4"><StatusBadge status="good" label="Closed" /></div>}
            </Card>
          ))}
        </div>
        <PreviewNote needs={MODULE_ROUTES.appeals} />
      </div>
    </>
  );
}
