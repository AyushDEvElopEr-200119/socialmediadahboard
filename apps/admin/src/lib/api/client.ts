import "server-only";
import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { ApiError, parseProblem } from "./problem";

type Options = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Required by the backend on mutating POSTs; generated if not given. */
  idempotencyKey?: string;
  timeoutMs?: number;
  /** Short-lived admin JWT (audience "admin"). Comes from the OIDC exchange once that exists. */
  accessToken?: string;
};

/**
 * Server-side fetch to the NestJS backend. Runs only on the server (BFF), so backend
 * tokens never reach the browser. Errors become ApiError with the backend's request id.
 */
export async function backendFetch<T>(path: string, opts: Options = {}): Promise<T> {
  const method = opts.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json, application/problem+json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET") headers["Idempotency-Key"] = opts.idempotencyKey ?? randomUUID();
  if (opts.accessToken) headers.Authorization = `Bearer ${opts.accessToken}`;

  const res = await fetch(new URL(path, env().BACKEND_URL), {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 5000),
    cache: "no-store",
  });
  const requestId = res.headers.get("x-request-id");
  const text = await res.text();
  const body = text ? safeJson(text) : undefined;
  if (!res.ok) throw new ApiError(parseProblem(res.status, body), requestId);
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
