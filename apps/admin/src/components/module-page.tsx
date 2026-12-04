import "server-only";
import type { ReactNode } from "react";
import { checkPermission } from "@/lib/auth/session";
import type { AdminSession } from "@/lib/auth/token";
import { describeError } from "@/lib/api/problem";
import { dataSource } from "@/lib/data/source";
import type { ModuleData, ModuleKey } from "@/lib/data/modules";
import { findNavItem, type NavItem } from "@/lib/nav";
import { PageHeader } from "./page-header";
import { ErrorNotice, NoAccess } from "./notices";

type Loaded<K extends ModuleKey> = { ok: true; item: NavItem; data: ModuleData[K]; session: AdminSession } | { ok: false; node: ReactNode };

/** Shared guard for every module screen: permission check, data load, and a request-id-only error state. */
export async function loadModule<K extends ModuleKey>(slug: string, key: K): Promise<Loaded<K>> {
  const item = findNavItem(slug);
  if (!item) throw new Error(`Unknown nav slug ${slug}`);
  const access = await checkPermission(item.permission);
  // Viewing needs the role grant; mutating actions additionally need an elevation (checked per action).
  if (!access.ok && access.reason === "forbidden") return { ok: false, node: <NoAccess /> };
  try {
    return { ok: true, item, data: await dataSource().getModule(key), session: access.session };
  } catch (error) {
    const { message, requestId } = describeError(error);
    return {
      ok: false,
      node: (
        <>
          <PageHeader title={item.label} description={item.summary} />
          <ErrorNotice message={message} requestId={requestId} />
        </>
      ),
    };
  }
}
