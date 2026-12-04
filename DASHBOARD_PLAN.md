# Plan: Admin & Operations Dashboard: AI Social Lifestyle Platform

> **Assumption:** "dashboard" means the **admin/operations console** (`apps/admin`). The product PRD lists it as the web surface for FR-14 (Moderation) and FR-15 (Admin). The **partner portal** (Pillar G, T3) and **creator analytics** are later phases of the same codebase (Phase 6).

## Context

The three documents describe an India-first, Gen Z social plus experience-booking app:
- **Product Strategy & PRD v1.0:** pillars A–G, FR-01…FR-15, MVP 0→3, and the north-star metrics in §13.
- **Backend PRD:** Aadhaar OVSE verification, tiers T0–T3, the DPDP consent ledger, the identity vault, and the booking state machine.
- **Technical Datasheet:** a NestJS 11 backend (`social-backend.zip`) that implements auth, verification, consent, profile, follow/block, posts/feed, bookings with signed webhooks, the hash-chained audit log, the outbox and health.

The PRD says every privileged action must be permissioned and audited. It also asks for staffed moderation, booking exception handling, DPDP rights requests within SLA, and business dashboards (bookings, payments, AI cost). No admin surface exists yet: the working directory is empty and the backend exposes **only end-user routes**. This plan builds the console and lists the backend admin APIs it needs.

**Key gap:** for each screen below, the **Data** column says whether it is ✅ live today, 🔧 needs a new backend module, or 🧪 runs on mock data until then.

---

## 1. Stack & repo placement

| Concern | Choice | Why (doc ref) |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript strict | PRD §9.1 "Web/admin: Next.js + TypeScript" |
| Location | `platform/apps/admin/` (monorepo per PRD §9.6) | Shares API types with mobile/web |
| UI | Tailwind + shadcn/ui; TanStack Table; Recharts for KPI charts | Dense ops tables, accessible components |
| Data fetching | Server Components + Route Handlers as a **BFF**; TanStack Query for client polling | Tokens never reach the browser |
| API client | Generated from backend **OpenAPI 3.1** (`openapi-typescript` + `openapi-fetch`) | Backend PRD §8 contract tests |
| Forms/validation | react-hook-form + zod (mirrors backend whitelist ValidationPipe) | |
| Mocking | MSW handlers per module, toggled by `NEXT_PUBLIC_DATA_MODE=mock\|live` | Build UI ahead of 🔧 modules |
| Tests | Vitest + Testing Library; Playwright E2E against docker-compose backend | |
| Hosting | **Open decision.** The data must stay in India regions (Backend PRD §2) and the documented infrastructure is K8s + Argo CD (§10), so default to a container on that cluster | |

**Design direction (PRD §6.4):** dark navy foundation with one bright accent, dense and trustworthy. Use a separate "ops" visual weight so the console is never confused with the consumer app.

## 2. Admin auth, RBAC & safety rails (build first)

From Backend PRD §4.4 "Admin auth", §5.7 and FR-15:
- **SSO via OIDC** (Google Workspace/Okta, open decision) with **hardware security keys (WebAuthn)** mandatory. This is *not* the consumer OTP/passkey flow.
- The BFF holds the admin session in an httpOnly, SameSite=strict cookie. It calls the backend with a short-lived admin JWT (separate audience `admin`).
- **Roles:** `viewer`, `moderator`, `support`, `bookings_ops`, `finance`, `privacy_officer` (Grievance/DPO), `partner_manager`, `super_admin`.
- **Just-in-time elevation:** sensitive actions (PII reveal, refund, ban, flag change, deletion override) need a time-boxed grant with a reason, and some need approval. A banner shows the active elevation and its countdown.
- **PII masked by default** (phone `+91 ••••• ••321`, email masked). A "Reveal" needs elevation plus a reason, and writes an audit row.
- **Every mutating action** sends an `Idempotency-Key`, requires a reason field, and appears in the audit log.
- Respect backend conventions: cursor pagination (`?cursor=&limit≤50`), RFC 9457 `problem+json` errors mapped to toasts, `RateLimit-*`/429 handling, and `X-Request-Id` shown in error details for support.
- **No PII in URLs.** Search for phone/email is a POST body; the backend does an **HMAC lookup** because phone is stored as `phone_hmac` plus ciphertext.
- Register the console origin in the backend **CORS allow-list** and set a strict CSP on the console itself.
- The console **never talks to the identity vault.** It shows attestations only (tier, `is_adult`, method, verified_at).

## 3. Information architecture & screens

Sidebar groups: **Overview · People · Trust & Safety · Commerce · Privacy · AI · Platform**

| # | Screen | Contents | Role | Data |
|---|---|---|---|---|
| 3.1 | **Overview / KPIs** | North-star "weekly successful social plans", WAU creators/sharers, D1/D7/D30 retention, funnel discovery→detail→booking, booking completion and refund rate, AI task success and cost per task, reports per active user, moderation time. All from PRD §13 | viewer+ | 🧪 → 🔧 (needs a pseudonymised analytics store, ClickHouse per Backend PRD §7) |
| 3.2 | **Users** list + detail | HMAC search by phone/username, tier badge T0–T3, status, sessions/devices (revoke), follows/blocks counts, posts, bookings, consents, reports against. Actions: suspend, force logout, revoke device | support | Partial ✅ (`users`, `profiles`, `sessions` tables exist) + 🔧 admin endpoints |
| 3.3 | **Verification** | Tier distribution, verification success rate (MVP 1 gate ≥ 90%), method split (aadhaar_avc / digilocker / alt_id), duplicate-credential flags, revocations. Attestation metadata only | support, privacy_officer | 🔧 (aggregates from the identity service via the core; no vault access) |
| 3.4 | **Moderation queue** | Reports by severity/SLA timer, content preview (posts, stories, comments; **DMs only as reported content**, because DMs are E2EE), reporter/target context, action (remove, warn, restrict, ban), appeal link. Every action attributed | moderator | 🔧 (`reports`, `moderation_cases`, `actions`, `appeals` from the Backend PRD ops schema) |
| 3.5 | **Appeals** | Appeal queue, original decision, second-reviewer rule, outcome | moderator (senior) | 🔧 |
| 3.6 | **Content** | Post lookup, visibility, soft-delete/restore, CSAM/terror hash-match holds (read-only, legal escalation) | moderator | Partial ✅ (`posts`) + 🔧 |
| 3.7 | **Bookings** | Search by booking id/user, a timeline of state transitions (`initiated → pending → confirmed …`) from audit/outbox, provider ref, amount in **paise → ₹ formatting**, version | bookings_ops | Partial ✅ (`bookings` table, state machine) + 🔧 admin read API |
| 3.8 | **Exception & reconciliation queue** | Bookings stuck in `pending`/uncertain, payment-vs-provider mismatches, duplicate webhooks. Actions: re-query provider status, mark failed, start refund (each idempotent, reasoned and audited). MVP 2 gate: zero unreconciled orders for 2 weeks | bookings_ops, finance | 🔧 |
| 3.9 | **Payments & ledger** | Payment attempts, refunds, daily ledger balance vs gateway vs provider report, settlements | finance | 🔧 (payments/ledger module not built) |
| 3.10 | **Catalog & providers** | Providers, adapter health, listings with last-updated/availability source, inventory snapshot freshness | partner_manager | 🔧 (MVP 2) |
| 3.11 | **Privacy / DPDP rights** | Rights requests (export ≤ 72 h, deletion ≤ 30 days with the 14-day grace countdown, consent withdrawal ≤ 24 h, grievance acknowledged within 24 h) with SLA timers. Consent purpose opt-in rates across the 11 purposes. Deletion job status and crypto-shred confirmation | privacy_officer | Partial ✅ (consents, data-export, deletion exist per user) + 🔧 admin queue/aggregates, grievances |
| 3.12 | **Audit log** | Filterable append-only log (actor, action, target, request id), **chain-verification status** from `maintenance.job` (green, or red when exit code 2), export for auditors | super_admin, privacy_officer | ✅ table + 🔧 read endpoint |
| 3.13 | **AI usage & cost** | Requests by task (plan, caption, summarise), cost per user and per completed task, latency p95 (planner ≤ 4 s), refusals, consent-denied calls, quota/tier usage | viewer+ | 🔧 (AI gateway not built; 🧪 meanwhile) |
| 3.14 | **Communities** | Community list, private/public, reports, moderators | moderator | 🔧 (MVP 1) |
| 3.15 | **Notifications & feature flags** | Flag list with per-env/percentage rollout (change needs elevation), notification templates/categories | super_admin | 🔧 (`feature_flags` in the ops schema) |
| 3.16 | **System health** | `/health/live` and `/health/ready`, outbox backlog (unpublished rows), RabbitMQ queue depth, SLO tiles (feed p95 ≤ 250 ms, write ≤ 400 ms, booking availability 99.95%). Links out to Grafana | viewer+ | ✅ health + 🔧 metrics endpoint |
| 3.17 | **Admin team & roles** | Invite admins, assign roles, JIT grants history | super_admin | 🔧 |

## 4. Backend additions required (NestJS `admin/` module)

New module `src/modules/admin/` behind an `AdminAuthGuard` (OIDC-issued admin JWT, audience `admin`), plus `@RequireAdminRole(...)` and `@RequireElevation(...)` decorators. Every handler writes `audit_logs` in the same transaction, as the existing modules do.

**Migrations (new tables):** `ops.admin_users`, `ops.admin_roles`, `ops.elevation_grants`, `ops.reports`, `ops.moderation_cases`, `ops.moderation_actions`, `ops.appeals`, `ops.feature_flags`, `privacy.rights_requests`, `privacy.grievances`. Keep `synchronize` off, as the security checker enforces.

**Endpoints (all `/v1/admin/...`, cursor-paginated):**
- `POST users/search` (HMAC lookup in the body), `GET users/:id`, `POST users/:id/suspend`, `DELETE users/:id/sessions/:sid`, `POST users/:id/pii-reveal` (elevated)
- `GET reports`, `POST reports/:id/actions`, `GET appeals`, `POST appeals/:id/decision`
- `GET bookings`, `GET bookings/:id/timeline`, `GET bookings/exceptions`, `POST bookings/:id/requery`, `POST bookings/:id/refund`
- `GET privacy/requests`, `GET privacy/consents/stats`, `GET grievances`, `POST grievances/:id/respond`
- `GET audit-logs`, `GET audit-logs/chain-status`
- `GET metrics/kpis?range=` and `GET metrics/system` (from the analytics store and Prometheus)
- `GET/PUT feature-flags/:key`, `GET/POST admin-users`, `POST elevations`

**Security checker update:** add the admin routes (none of them `@Public`), and add a rule that admin controllers must carry `AdminAuthGuard`.

## 5. Delivery phases (aligned to the backend roadmap)

| Phase | Backend release | Console scope | Exit gate |
|---|---|---|---|
| **P0: Foundation** | R0 | Monorepo app shell, design tokens, OIDC + WebAuthn admin login, RBAC, JIT elevation, PII masking components, API client generation, MSW mocks, audit log viewer, system health | Admin login works; every action audited; no PII in logs/URLs |
| **P1: Closed alpha ops** | MVP 0 | Users + detail, sessions revoke, Verification (T1), Moderation queue + Content, Privacy rights queue (export/deletion), Overview with mock KPIs | Moderation of reports end-to-end; deletion and export tracked to SLA |
| **P2: Social beta** | MVP 1 | Appeals, Communities, AI usage & cost, T2 verification stats, live KPIs from the analytics store, feature flags | AI consent checks visible in audit; verification ≥ 90% tracked |
| **P3: Experience pilot** | MVP 2 | Bookings, Exception & reconciliation queue, Payments & ledger, Catalog & providers | Zero unreconciled orders over 2 weeks, observable in the console |
| **P4: Social loop** | MVP 3 | Plans metrics (north-star), funnel discover→plan→book→share, AI planner quality | North-star tile live and trustworthy |
| **P5: Growth** | Growth | Partner portal (`apps/partner-portal`, T3 KYC, listings/inventory, sales), creator analytics, Consent Manager integration view | Partner onboarding self-serve |

## 6. Suggested folder layout

```
platform/apps/admin/
  app/(auth)/login/            # OIDC + security key
  app/(console)/layout.tsx     # sidebar, elevation banner, env badge
  app/(console)/overview/ users/ verification/ moderation/ appeals/
               content/ bookings/ exceptions/ payments/ catalog/
               privacy/ audit/ ai/ communities/ flags/ health/ team/
  app/api/bff/[...path]/route.ts  # authenticated proxy to /v1/admin
  lib/api/ (generated client, problem+json mapper, idempotency)
  lib/auth/ (session, roles, elevation)
  components/ (DataTable, MaskedField, ReasonDialog, StateTimeline,
               SlaTimer, KpiTile, MoneyPaise, TierBadge)
  mocks/ (MSW handlers per module)
  e2e/ (Playwright)
```

## 7. Verification

- **Unit:** masking, paise formatting, role/elevation gating, the problem+json mapper, SLA timer math.
- **Contract:** the generated client is checked against backend OpenAPI in CI, so drift fails the build.
- **E2E (Playwright)** against `docker compose up` of `social-backend` plus seeded synthetic data (never prod data, per Backend PRD §10):
  1. admin logs in → searches user by phone → sees masked PII → reveal requires elevation and creates an audit row
  2. moderator actions a report → the audit log shows actor and reason
  3. a booking stuck in `pending` appears in exceptions → requery → resolves
  4. a deletion request shows the 14-day countdown
  5. a viewer role cannot see mutate buttons and the API returns 403
- **Security:** CSP/HSTS headers, no tokens in browser storage, `npm run security:check` extended to admin routes, and an a11y pass (axe).

## 8. Dependencies & open questions

1. **Backend source:** `social-backend.zip` is not in this folder. It is needed to add the admin module and generate the API client.
2. **Which dashboard first:** admin/ops console (assumed), partner portal, or creator analytics?
3. **Hosting:** India-region K8s per the docs, or another host? (It must keep data in India.)
4. **Admin IdP:** Google Workspace, Okta, or another OIDC provider?
5. **Data first:** build the UI on mock data (MSW) while the backend admin module lands, or block on live APIs?
