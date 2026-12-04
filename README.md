# Ops Console: AI Social Lifestyle Platform

Internal admin and operations dashboard. The full plan is in [DASHBOARD_PLAN.md](DASHBOARD_PLAN.md). This repo holds **Phase 0 (foundation)** plus **design-complete screens for every module**, which run on mock data until the backend admin module exists.

## Run it

```bash
pnpm install
cp apps/admin/.env.example apps/admin/.env.local   # then set ADMIN_SESSION_SECRET (openssl rand -base64 48)
pnpm dev                                           # http://localhost:3001
```

With `AUTH_MODE=dev`, the login page has a **local-only role picker**, so you can try every role. It is refused when `NODE_ENV=production`.

| Command | What it does |
|---|---|
| `pnpm test` | Unit tests (Vitest) |
| `pnpm typecheck` | Route types + `tsc` |
| `pnpm lint` | ESLint |
| `pnpm build` | Production build |

## What P0 includes

- **Live-ready screens:** Overview (PRD §13 KPIs, north star, funnel), Audit log (hash-chain status, verify, filters, cursor paging), System health (probes, outbox, SLOs).
- **Module screens (mock data, marked "mock" in the nav):** Users, Verification, Moderation queue, Appeals, Reels & content, Dates safety, Communities, Goodwill, Bookings, Group trips & splits, Exceptions, Payments & ledger, Catalog & providers, AI clone oversight, AI usage & cost, DPDP rights, Feature flags, Admin team. Each one checks its permission, loads through `AdminDataSource.getModule()`, and shows its mutating buttons disabled, with the `/v1/admin/*` route each one needs. In live mode each screen shows "Backend route … is not built yet" (this path has not been run in a browser).
- **One real privileged action besides elevation:** on Users, **Reveal** shows a user's contact details. It needs `pii.reveal` plus an active elevation, takes the id in a POST body, and writes the audit row before returning anything. Phone numbers are otherwise masked on the server.
- **Admin auth:** a signed httpOnly `SameSite=strict` session cookie (8 h), 8 roles mapped to permissions, and just-in-time elevation (5–30 min, reason required) with a countdown banner. Every login, elevation and chain check writes an audit row before it succeeds (fail closed).
- **Security:** per-request nonce CSP (strict in production), HSTS, `frame-ancestors 'none'`, no `x-powered-by`, and a request id on every response. Env is validated at boot, and the console refuses to start in production with dev sign-in, mock data or placeholder secrets.
- **Data:** `DATA_MODE=mock` serves deterministic synthetic data from the server (shown with a "Mock data" badge). `DATA_MODE=live` calls the NestJS backend. Only `/health/*` exists there today; other screens show which `/v1/admin/*` route is missing.

## Layout

```
apps/admin/src
  proxy.ts               CSP nonce, request id, sign-in redirect
  instrumentation.ts     env check at boot
  lib/auth/              roles, session token, server actions
  lib/audit/             hash chain + recordAdminAction
  lib/data/              AdminDataSource: mock/ and live.ts
  lib/api/               backend client, RFC 9457 errors
  lib/pii/               masking + audited reveal action
  lib/data/modules.ts    module data shapes + the backend route each needs
  components/ui.tsx      shared kit: Card, Kpi, Pill, Table, Meter, FilterChips, ActionButton…
  components/module-page.tsx  permission + load + error guard used by every module screen
  app/(console)/         one folder per screen
```

## Not done yet (needs decisions or the backend)

- **SSO:** OIDC + hardware keys is a disabled button until the identity provider is chosen.
- **Backend admin module:** `/v1/admin/*` routes, admin JWT and tables (plan §4), which needs the `social-backend` source.
- **Plan change:** mocks are a server-side data adapter instead of MSW, so the browser never talks to the backend.

## Design

The colours and shapes come from the mobile app's UI deck: a near-black canvas, rounded 24 px cards, pill buttons and filter chips, Outfit display type, and coral / lime / lavender / teal / pink accents. Chart colours use a validated categorical palette. Status is always shown as icon + word, never colour alone. There are no inline `style` attributes, so the production CSP needs no `unsafe-inline`.

## Deviations from DASHBOARD_PLAN.md

- The app lives in `apps/admin`, not `platform/apps/admin`.
- It uses a hand-built UI kit instead of shadcn/TanStack Table/Recharts, and a server-side mock adapter instead of MSW. There is no BFF proxy route yet and no generated OpenAPI client.
- Sessions live only in the cookie, so a copied cookie cannot be revoked before it expires (8 h). This needs a server-side session store.
- An earlier production-mode run (`next start`) logged inline-style CSP violations in the browser console. This needs checking before release.
- In dev, `style-src` allows `'unsafe-inline'` because of Next's dev overlay, so inline-style regressions only show up in a production build.
- Module screens need a desktop width (about 1280 px or more). The sidebar does not collapse yet on narrow screens.
- There is no git repository yet.

## Not exercised in a browser yet

Elevation expiring on its own; audit filters and paging at depth; the broken-chain state; and the Support, Bookings ops, Finance, Privacy officer and Partner manager roles. Super admin, Viewer and Moderator have been checked.
