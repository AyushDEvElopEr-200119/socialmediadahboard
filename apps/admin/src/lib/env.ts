import "server-only";
import { z } from "zod";

const PLACEHOLDER = /^(change-me|changeme|secret|placeholder)$/i;

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATA_MODE: z.enum(["mock", "live"]).default("mock"),
    BACKEND_URL: z.url().default("http://localhost:3000"),
    AUTH_MODE: z.enum(["dev", "oidc"]).default("dev"),
    // Opt-in public demo: allows mock data and the developer role picker in a production build.
    // Anyone with the URL can sign in as any role, so never enable it with real data.
    DEMO_MODE: z.stringbool().default(false),
    ADMIN_SESSION_SECRET: z
      .string()
      .min(32, "ADMIN_SESSION_SECRET must be at least 32 characters")
      .refine((v) => !PLACEHOLDER.test(v), "ADMIN_SESSION_SECRET is still a placeholder"),
    OIDC_ISSUER: z.string().optional(),
    OIDC_CLIENT_ID: z.string().optional(),
    OIDC_CLIENT_SECRET: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && env.AUTH_MODE === "dev" && !env.DEMO_MODE) {
      ctx.addIssue({ code: "custom", message: "AUTH_MODE=dev is not allowed in production (set DEMO_MODE=true for a public demo)" });
    }
    if (env.NODE_ENV === "production" && env.DATA_MODE === "mock" && !env.DEMO_MODE) {
      ctx.addIssue({ code: "custom", message: "DATA_MODE=mock is not allowed in production (set DEMO_MODE=true for a public demo)" });
    }
    if (env.AUTH_MODE === "oidc" && !(env.OIDC_ISSUER && env.OIDC_CLIENT_ID && env.OIDC_CLIENT_SECRET)) {
      ctx.addIssue({ code: "custom", message: "AUTH_MODE=oidc needs OIDC_ISSUER, OIDC_CLIENT_ID and OIDC_CLIENT_SECRET" });
    }
  });

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated server environment. Throws on the first call if anything is missing or unsafe. */
export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "env"}: ${i.message}`).join("\n");
      throw new Error(`Admin console refused to start: invalid environment\n${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}

/** The developer role picker is allowed locally, or in production only when DEMO_MODE is on. */
export function devSignInAllowed(e: Env = env()): boolean {
  return e.AUTH_MODE === "dev" && (e.NODE_ENV !== "production" || e.DEMO_MODE);
}
