import { loadModule } from "@/components/module-page";
import { PageHeader } from "@/components/page-header";
import { Icon, type IconName } from "@/components/icons";
import { ActionButton, Card, CardTitle, FilterChips, Kpi, KpiRow, Pill, PreviewNote, type Tone } from "@/components/ui";
import { MODULE_ROUTES } from "@/lib/data/modules";
import { formatCompact } from "@/lib/format";

export const metadata = { title: "Reels & content" };

const TYPE: Record<string, { icon: IconName; tone: Tone }> = {
  reel: { icon: "image", tone: "coral" },
  post: { icon: "scroll", tone: "lavender" },
  story: { icon: "clock", tone: "pink" },
};
const STATE = {
  live: <Pill tone="teal" icon="check">Live</Pill>,
  held: <Pill tone="amber" icon="clock">Held</Pill>,
  removed: <Pill tone="critical" icon="x">Removed</Pill>,
};
const VIS = { public: "Public", followers: "Followers", close_friends: "Close friends" };

export default async function ContentPage({ searchParams }: PageProps<"/content">) {
  const res = await loadModule("content", "content");
  if (!res.ok) return res.node;
  const { data, item } = res;
  const st = (await searchParams).state;
  const active = st === "live" || st === "held" || st === "removed" ? st : undefined;
  const rows = active ? data.rows.filter((r) => r.state === active) : data.rows;

  return (
    <>
      <PageHeader eyebrow="Trust & Safety" title="Reels & content" description={item.summary} />
      <div className="flex flex-col gap-5">
        <KpiRow>
          <Kpi label="Items shown" value={data.rows.length} icon="image" tone="coral" />
          <Kpi label="Held for review" value={data.rows.filter((r) => r.state === "held").length} icon="clock" tone="amber" />
          <Kpi label="Hash-match holds" value={data.rows.filter((r) => r.hashMatch).length} icon="alert" tone="pink" hint="Legal escalation, read-only" />
          <Kpi label="Removed" value={data.rows.filter((r) => r.state === "removed").length} icon="x" tone="lavender" />
        </KpiRow>

        <Card>
          <CardTitle
            sub="Previews are captions only; media opens in the secured viewer"
            action={
              <FilterChips
                base="/content"
                param="state"
                active={active ?? ""}
                options={[{ value: "", label: "All" }, { value: "live", label: "Live" }, { value: "held", label: "Held" }, { value: "removed", label: "Removed" }].map((o) => ({ ...o, count: o.value ? data.rows.filter((r) => r.state === o.value).length : data.rows.length }))}
              />
            }
          >
            Content
          </CardTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {rows.map((c) => (
              <article key={c.id} className="flex flex-col rounded-2xl border border-line bg-surface-2/50 p-4">
                <div className="flex items-center justify-between">
                  <Pill tone={TYPE[c.type]!.tone} icon={TYPE[c.type]!.icon}>
                    {c.type[0]!.toUpperCase() + c.type.slice(1)}
                  </Pill>
                  {STATE[c.state]}
                </div>
                <p className="mt-3 font-display text-lg font-semibold leading-snug">{c.caption}</p>
                <p className="mt-1 text-xs text-ink-3">
                  @{c.author} · {VIS[c.visibility]} · <span className="font-mono">{c.id}</span>
                </p>
                <div className="mt-3 flex items-center gap-4 text-xs text-ink-2">
                  <span className="flex items-center gap-1"><Icon name="activity" size={13} />{formatCompact(c.views)} views</span>
                  <span className={`flex items-center gap-1 ${c.reports > 1 ? "text-coral" : ""}`}><Icon name="flag" size={13} />{c.reports} reports</span>
                </div>
                {c.hashMatch && (
                  <p className="mt-3 flex items-center gap-2 rounded-xl bg-critical/10 px-3 py-2 text-xs text-critical">
                    <Icon name="alert" size={13} /> Hash match: preserved for legal escalation, not viewable here
                  </p>
                )}
                <div className="mt-auto flex justify-end gap-2 pt-4">
                  {c.state === "removed" ? (
                    <ActionButton needs="POST /v1/admin/content/:id/restore">Restore</ActionButton>
                  ) : (
                    !c.hashMatch && <ActionButton tone="coral" needs="POST /v1/admin/content/:id/remove">Soft-delete</ActionButton>
                  )}
                </div>
              </article>
            ))}
          </div>
        </Card>
        <PreviewNote needs={MODULE_ROUTES.content} />
      </div>
    </>
  );
}
