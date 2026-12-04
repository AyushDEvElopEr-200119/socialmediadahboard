/** RFC 9457 problem+json, as every backend error is shaped (datasheet §5). */
export type Problem = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  code?: string;
  instance?: string;
};

export class ApiError extends Error {
  constructor(
    readonly problem: Problem,
    readonly requestId: string | null,
  ) {
    super(problem.detail ?? problem.title);
    this.name = "ApiError";
  }
}

export function parseProblem(status: number, body: unknown): Problem {
  if (body && typeof body === "object" && "title" in body && typeof (body as Problem).title === "string") {
    const b = body as Partial<Problem>;
    return {
      type: typeof b.type === "string" ? b.type : "about:blank",
      title: b.title!,
      status: typeof b.status === "number" ? b.status : status,
      detail: typeof b.detail === "string" ? b.detail : undefined,
      code: typeof b.code === "string" ? b.code : undefined,
      instance: typeof b.instance === "string" ? b.instance : undefined,
    };
  }
  return { type: "about:blank", title: defaultTitle(status), status };
}

function defaultTitle(status: number): string {
  if (status === 401) return "Not signed in";
  if (status === 403) return "Not allowed";
  if (status === 404) return "Not found";
  if (status === 429) return "Too many requests";
  if (status >= 500) return "Backend error";
  return "Request failed";
}

/** A message safe to show an admin: never echoes PII, always gives the request id for support. */
export function describeError(error: unknown): { message: string; requestId: string | null } {
  if (error instanceof ApiError) return { message: error.problem.title, requestId: error.requestId };
  return { message: "Something went wrong", requestId: null };
}
