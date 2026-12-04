import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status";
import { ActionButton, Avatar, Card, CardTitle, Grid, IconTile, Kpi, KpiRow, Pill, PreviewNote, Table, Td, Th } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatAgo } from "@/lib/format";

export const metadata = { title: "Admin team" };

export default async function TeamPage() {
  const res = await loadModule("team", "team");
  if (!res.ok) return res.node;
  const { data, item } = res;

  return (
    <>
      <PageHeader eyebrow="Platform" title="Admin team" description={item.summary}>
        <ActionButton tone="coral" icon="users" needs="POST /v1/admin/admin-users">Invite admin</ActionButton>
      </PageHeader>
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Admins" value={data.admins.length} icon="userCog" tone="coral" />
          <Kpi label="Active in last hour" value={data.admins.filter((a) => a.lastActiveMin < 60).length} icon="activity" tone="teal" />
          <Kpi label="Elevations (30 d)" value={data.admins.reduce((a, b) => a + b.elevations30d, 0)} icon="key" tone="lavender" />
          <Kpi label="Sign-in" value="SSO + key" icon="lock" tone="lime" hint="Hardware security key required" />
        </KpiRow>

        <Grid>
          <Card className="xl:col-span-7">
            <CardTitle sub="Roles decide what each admin can see and do">Members</CardTitle>
            <Table caption="Admin team">
              <thead>
                <tr>
                  <Th>Admin</Th>
                  <Th>Role</Th>
                  <Th>Last active</Th>
                  <Th right>Elevations 30 d</Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {data.admins.map((a) => (
                  <tr key={a.name}>
                    <Td>
                      <span className="flex items-center gap-3">
                        <Avatar name={a.name} size="sm" />
                        <span className="font-semibold">{a.name}</span>
                      </span>
                    </Td>
                    <Td><Pill tone={a.role === "Super admin" ? "coral" : "neutral"}>{a.role}</Pill></Td>
                    <Td>{a.lastActiveMin < 15 ? <StatusBadge status="good" label="Online" /> : <span className="text-ink-2">{formatAgo(a.lastActiveMin)}</span>}</Td>
                    <Td right className="tabular">{a.elevations30d}</Td>
                    <Td right><ActionButton needs="PUT /v1/admin/admin-users/:id/role">Change role</ActionButton></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card tone="lavender" className="xl:col-span-5">
            <CardTitle sub="Just-in-time grants with their reasons">Recent elevations</CardTitle>
            <ul className="flex flex-col gap-3">
              {data.elevations.map((e, i) => (
                <li key={i} className="flex items-start gap-3 rounded-2xl bg-canvas/40 p-3">
                  <IconTile icon="key" tone="lavender" />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{e.admin} <span className="font-normal text-ink-3">· {e.minutes} min · {e.daysAgo === 0 ? "today" : `${e.daysAgo} d ago`}</span></p>
                    <p className="text-ink-2">{e.reason}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Grid>
        <PreviewNote needs={MODULE_ROUTES.team} />
      </div>
    </>
  );
}
