"use server";

import { z } from "zod";
import { checkPermission } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/audit/record";
import { dataSource } from "@/lib/data/source";
import { describeError } from "@/lib/api/problem";

export type RevealState = { contact?: { phone: string; email: string }; error?: string; requestId?: string | null } | undefined;

const schema = z.object({ userId: z.string().regex(/^usr_[a-z0-9-]{4,40}$/i) });

/**
 * Reveal one user's contact details (Backend PRD §5.7). Needs pii.reveal AND an active elevation.
 * The audit row is written before the value is fetched or returned: no audit, no reveal.
 * The id arrives in the POST body, never in a URL.
 */
export async function revealContact(_: RevealState, form: FormData): Promise<RevealState> {
  const access = await checkPermission("pii.reveal");
  if (!access.ok) return { error: access.reason === "forbidden" ? "Your role cannot reveal contact details." : "Elevate access first (top bar), then reveal." };
  const parsed = schema.safeParse({ userId: form.get("userId") });
  if (!parsed.success) return { error: "Unknown user." };
  try {
    await recordAdminAction(access.session, "users.pii_revealed", { target: { type: "user", id: parsed.data.userId }, reason: access.session.elevation?.reason });
    return { contact: await dataSource().revealContact(parsed.data.userId) };
  } catch (error) {
    const { message, requestId } = describeError(error);
    return { error: message, requestId };
  }
}
