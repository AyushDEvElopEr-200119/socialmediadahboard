import { requireSession } from "@/lib/auth/session";
import { dataSource } from "@/lib/data/source";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

export default async function ConsoleLayout({ children }: LayoutProps<"/">) {
  const session = await requireSession();
  return (
    <div className="flex min-h-screen">
      <Sidebar role={session.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar session={session} dataMode={dataSource().mode} />
        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
