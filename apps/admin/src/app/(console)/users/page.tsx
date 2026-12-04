import { hasPermission } from "@/lib/auth/roles";
import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { RevealContact } from "@/components/reveal-contact";
import { StatusBadge } from "@/components/status";
import { Icon } from "@/components/icons";
import { ActionButton, Avatar, Card, CardTitle, FilterChips, Kpi, KpiRow, Pill, PreviewNote, Table, Td, Th, EmptyRow, type Tone } from "@/components/ui";
import { MODULE_ROUTES, type Tier } from "@/lib/data/modules";
import { formatAgo, formatCompact } from "@/lib/format";

export const metadata = { title: "Users" };

const TIER: Record<Tier, { label: string; tone: Tone }> = {
  T0: { label: "T0 · Registered", tone: "neutral" },
  T1: { label: "T1 · 18+", tone: "sky" },
  T2: { label: "T2 · ID verified", tone: "teal" },
  T3: { label: "T3 · Creator / biz", tone: "lavender" },
};

const STATUS = {
  active: <StatusBadge status="good" label="Active" />,
  suspended: <StatusBadge status="critical" label="Suspended" />,
  deletion_pending: <StatusBadge status="warning" label="Deletion pending" />,
};

export default async function UsersPage({ searchParams }: PageProps<"/users">) {
  const res = await loadModule("users", "users");
  if (!res.ok) return res.node;
  const { data, item, session } = res;
  const canReveal = hasPermission(session.role, "pii.reveal");
  const tier = (await searchParams).tier;
  const active = typeof tier === "string" && tier in TIER ? (tier as Tier) : undefined;
  const rows = active ? data.rows.filter((r) => r.tier === active) : data.rows;

  return (
    <>
      <PageHeader eyebrow="People" title="Users" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Total users" value={formatCompact(data.total)} icon="users" tone="coral" hint="All tiers" />
          <Kpi label="New this week" value={formatCompact(data.newThisWeek)} icon="sparkles" tone="lime" />
          <Kpi label="Suspended" value={data.suspended.toLocaleString("en-IN")} icon="lock" tone="pink" />
          <Kpi label="Deletion pending" value={data.deletionPending} icon="clock" tone="amber" hint="14-day grace window" />
        </KpiRow>

        <Card>
          <CardTitle sub="Phone and email search run as an HMAC lookup in a POST body. They never go in the URL.">Find a user</CardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-w-72 flex-1 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 py-2.5 text-sm text-ink-3">
              <Icon name="users" size={16} />
              <span className="sr-only">Phone, email or username</span>
              <input disabled placeholder="Phone, email or @username" className="w-full bg-transparent outline-none placeholder:text-ink-3" />
            </label>
            <ActionButton tone="coral" icon="bolt" needs={MODULE_ROUTES.users}>Search</ActionButton>
          </div>
        </Card>

        <Card>
          <CardTitle
            sub={`${rows.length} shown · contact details masked; Reveal needs elevation and is audited`}
            action={
              <FilterChips
                base="/users"
                param="tier"
                active={active ?? ""}
                options={[{ value: "", label: "All" }, ...(["T0", "T1", "T2", "T3"] as const).map((t) => ({ value: t, label: t, count: data.rows.filter((r) => r.tier === t).length }))]}
              />
            }
          >
            Recently active
          </CardTitle>
          <Table caption="Users">
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Contact</Th>
                <Th>Tier</Th>
                <Th>Status</Th>
                <Th right>Goodwill</Th>
                <Th right>Reports</Th>
                <Th>Last active</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <EmptyRow cols={8}>No users in this tier.</EmptyRow>}
              {rows.map((u) => (
                <tr key={u.id} className="hover:bg-surface-2/60">
                  <Td>
                    <span className="flex items-center gap-3">
                      <Avatar name={u.name} size="sm" />
                      <span>
                        <span className="block font-semibold">{u.name}</span>
                        <span className="block text-xs text-ink-3">@{u.username} · {u.city} · {u.devices} device{u.devices > 1 ? "s" : ""}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <RevealContact userId={u.id} masked={u.phoneMasked} canReveal={canReveal} />
                  </Td>
                  <Td>
                    <Pill tone={TIER[u.tier].tone}>{TIER[u.tier].label}</Pill>
                  </Td>
                  <Td>{STATUS[u.status]}</Td>
                  <Td right className="tabular font-semibold text-lime">{u.goodwill}</Td>
                  <Td right className="tabular">{u.openReports > 0 ? <Pill tone="coral" icon="flag">{u.openReports}</Pill> : <span className="text-ink-3">0</span>}</Td>
                  <Td muted className="whitespace-nowrap">{formatAgo(u.lastActiveMin)}</Td>
                  <Td>
                    <span className="flex justify-end">
                      <ActionButton needs="POST /v1/admin/users/:id/suspend">Suspend</ActionButton>
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <PreviewNote needs={MODULE_ROUTES.users} />
      </div>
    </>
  );
}
