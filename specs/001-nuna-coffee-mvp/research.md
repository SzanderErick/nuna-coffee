# Phase 0 Research — Nuna Coffee MVP

**Feature**: `001-nuna-coffee-mvp` · **Date**: 2026-12-22 · **Plan**: [plan.md](./plan.md)

All Technical Context unknowns are resolved below. Each decision records rationale and alternatives
considered. Canonical details live in [data-model.md](./data-model.md) and
[contracts/integrations.md](./contracts/integrations.md).

## R1. Application Stack, Hosting, and Layout

- **Decision**: Single Next.js 15 (App Router) + TypeScript strict + Tailwind CSS v4 application
  deployed on Vercel. One repo (no backend/frontend split): `src/app` (pages + Route Handlers),
  `src/modules` (vertical feature modules M1–M5), `src/components/ui`, `src/lib` (domain + Supabase
  server helpers), `supabase/migrations`, `scripts/seed.ts`, `tests`, `e2e`. React 19 UI with
  TanStack Query, Radix primitives, React Hook Form + Zod, Zustand persisted cart, lucide icons.
- **Rationale**: Vercel + Next.js gives managed builds, serverless Route Handlers, and static/edge
  delivery with minimal DevOps. A single TypeScript app keeps frontend and server contracts close
  while preserving module boundaries. Tailwind keeps the mobile-first UI consistent with zero CSS
  runtime. Confirmed stack per requirements.
- **Alternatives considered**: Separate Vite SPA + Fastify/Drizzle/SQLite backend (rejected: replaced
  by confirmed stack; more moving parts and separate deploy); Remix/Astro (rejected: team-confirmed
  Next.js/Vercel); Pages Router (rejected: App Router is current default with Route Handlers and
  server components).

## R2. Database, Migrations, and Transactions

- **Decision**: Supabase PostgreSQL managed by SQL migrations in `supabase/migrations/0001_init.sql`
  (tables/enums/CHECKs/indexes/triggers/RLS/storage buckets). RLS enabled on every application
  table with **no** policies for `anon` or non-admin `authenticated`; all access occurs in server
  Route Handlers/services using the server-only service-role client after validation or
  Supabase-session verification. Atomic order creation uses a PostgreSQL function/RPC
  (`create_order`) that increments `order_counters` for the `America/La_Paz` business date with
  `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING`, inserts order/items/options/initial event in
  one transaction. Status transitions use a conditional SQL update guarded by current status in a
  transaction so races yield one success and one conflict. `supabase gen types` (or hand-written
  `src/lib/supabase/types.ts`) supplies row types.
- **Rationale**: Postgres is the confirmed store; RPC transactions guarantee gap-free daily order
  numbers and atomic snapshots/audit events. Deny-by-default RLS prevents the public anon key from
  reading/writing tables directly while server routes expose only validated public projections. SQL
  migrations are reviewable and reproducible locally with `supabase db reset`.
- **Alternatives considered**: Direct client-side Supabase queries (rejected: leaks rules, harder
  validation, RLS sprawl); application-side counter increment without transaction (rejected: race
  duplicates/gaps); Prisma/Drizzle on Supabase Postgres (rejected: extra layer; confirmed stack uses
  Supabase client; a server-only repository wrapper over Supabase is used).

## R3. API Contract and Error Format

- **Decision**: Contract-first REST under `/api`, documented in OpenAPI 3.1 at
  `specs/001-nuna-coffee-mvp/contracts/openapi.yaml` (26 paths / 31 operations / 54 schemas).
  `POST /api/orders` and QR upload use `multipart/form-data`; others JSON. Errors always use
  `{ "error": { "code", "message", "fieldErrors"?, "details"? } }` with stable `SCREAMING_SNAKE_CASE`
  codes (see `order-lifecycle.md` §4). Route Handlers parse with Zod, call domain services, and map
  `AppError`/Zod/Supabase errors to the envelope; unexpected errors return generic `500
  INTERNAL_ERROR` with a request id.
- **Rationale**: A language-agnostic contract supports route-handler contract tests and future
  clients, while one envelope lets the UI map business errors (`STORE_CLOSED`,
  `DELIVERY_UNAVAILABLE`, `QR_NOT_CONFIGURED`, `PROOF_*`, `PRICE_CHANGED`, etc.) to Spanish messages.
- **Alternatives considered**: GraphQL/tRPC (rejected: unnecessary coupling/overhead); Next.js
  Server Actions for all mutations (rejected: harder to contract-test and to keep multipart/upload
  file semantics explicit; Route Handlers are testable as HTTP); ad-hoc error shapes (rejected:
  unstable UX mapping).

## R4. Freshness Without Real-Time Infrastructure

- **Decision**: Polling with TanStack Query. Tracking polls every 5 s while status is active,
  stops on `COMPLETED`/`CANCELLED`, refetches on focus/visibility. Admin board polls active +
  visible history every 5 s and refetches on focus. Public menu/store status refetches on
  mount/focus and every 30 s while visible. Admin layout polls settings/warnings every ≤ 60 s and on
  navigation/focus. Server computes `isOpenNow` on every status/menu/order request.
- **Rationale**: Meets ≤ 10 s visibility requirement per constitution Principle VI with simple
  testing. TanStack Query preserves previous data on refetch errors, deduplicates requests, and
  supports background pause. No WebSocket/SSE serverless constraints.
- **Alternatives considered**: Supabase Realtime channels (rejected for MVP: extra subscription/auth
  surface, harder E2E determinism); SSE/WebSocket (rejected: Vercel/serverless complexity);
  manual refresh only (rejected: violates success criteria).

## R5. Cart State and Server-Authoritative Checkout

- **Decision**: Cart is browser-only Zustand store persisted to versioned `localStorage`
  (`nuna.cart.v1`), storing product id, sorted option ids, quantity, item note, display snapshot.
  Checkout submits multipart `payload` JSON (ids, quantities, notes, customer fields,
  fulfillment/payment fields, optional expected prices/total for staleness) + optional `paymentProof`
  binary. Server ignores client money for persistence, recomputes totals from DB, returns
  `PRICE_CHANGED` with current totals when stale, and returns specific availability/selection errors.
  Cart clears only on `201`.
- **Rationale**: Guest checkout needs no customer auth or server cart. Server recomputation closes
  price tampering; expected values give honest stale-price UX. `PRICE_CHANGED` avoids silently
  charging a different price.
- **Alternatives considered**: Server-side anonymous carts (rejected: extra storage/cleanup);
  trusting client totals (rejected: violates Principle III); two-step upload then order (rejected:
  allows orphaned proofs and more states; single multipart submission keeps validation/cleanup clear).

## R6. Order Numbering and Tracking Tokens

- **Decision**: Business date = current date in `America/La_Paz` formatted `YYYYMMDD`; counter row
  `order_counters(dateKey)` incremented atomically inside `create_order`; `orderNumber =
  N-{YYYYMMDD}-{NNN}` (3-digit zero-padded, expands after 999). `trackingToken` = 24 random bytes
  base64url (32 chars, 192 bits) generated with `crypto.randomBytes`/Web Crypto; unique constraint
  with retry on collision. Tracking URL `/order/{trackingToken}`; public lookup by token only.
- **Rationale**: Spoken order numbers are easy at the counter and reset daily; the counter table
  never reuses numbers. High-entropy tokens prevent order enumeration without customer accounts.
- **Alternatives considered**: UUID as public identifier (rejected: hard to communicate); global
  autoincrement (rejected: leaks volume, no daily reset); lookup by order number (rejected: privacy
  enumeration risk).

## R7. Admin Authentication (Supabase Auth, Admin Only)

- **Decision**: Supabase Auth email/password via `@supabase/ssr` cookie sessions. Routes:
  `POST /api/admin/auth/login` (`signInWithPassword`, sets SSR cookies), `POST /api/admin/auth/logout`
  (`signOut`, clears cookies), `GET /api/admin/auth/me`. Every `/api/admin/*` Route Handler creates a
  cookie-bound server Supabase client and calls `auth.getUser()`; missing/error → `401
  UNAUTHENTICATED`. Optional `ADMIN_EMAILS` server allowlist → `403 FORBIDDEN` when authenticated
  email not listed. `src/middleware.ts` refreshes cookies and redirects unauthenticated `/admin/*`
  page requests to `/admin/login?next=...`; protected layout re-checks server-side. Public sign-ups
  are disabled in Supabase Auth settings; admins are created manually (dashboard or seed script via
  service-role `auth.admin.createUser`). Browser client only uses anon key; service-role client is
  isolated in `src/lib/supabase/admin.ts` and imported only by server code.
- **Rationale**: Offloads password hashing, sessions, email flows, and token refresh to Supabase;
  cookies are HttpOnly/SameSite by @supabase/ssr. No customer accounts per requirements.
- **Alternatives considered**: Custom JWT/password auth (rejected: replaced by confirmed Supabase
  Auth; more security code to maintain); Supabase magic links (rejected for MVP: email dependency
  for a single-shop admin; password is simpler locally); customer accounts (explicitly out of scope).

## R8. Supabase Storage: Payment QR and Proofs

- **Decision**:
  - Bucket `payment-qr` (public read): admin uploads/replaces single object `current.<ext>` via
    `POST /api/admin/payment-qr` multipart field `file` (JPEG/PNG/WebP, 1 byte–5 MiB). Server
    validates, uploads with service-role `storage.from('payment-qr').upload(path, file, { upsert:
    true, contentType })`, updates `StoreSettings.paymentQrImagePath/ImageUrl/UpdatedAt` lands
    public URL `.../storage/v1/object/public/payment-qr/current.<ext>?v=<epochMs>`. Failure leaves
    previous settings intact (`500 UPLOAD_FAILED`). No anon write policies.
  - Bucket `payment-proofs` (private): during QR order creation, server validates payload/proof,
    generates `orderId`/`proofUuid`, uploads to `orders/{orderId}/{proofUuid}.{ext}` with
    service-role, stores path/MIME/size/uploadedAt on `Order`; on DB transaction failure deletes
    object best-effort. Admin detail generates signed URL via `createSignedUrl(path, 600)` (TTL ≤
    600 s). No anon/authenticated storage policies. Make payload receives a separate signed URL with
    TTL ≤ 24 h.
  - Validation checks declared MIME + extension, `file.size > 0 && <= 5_242_880`, and rejects other
    types; image decoding/basic magic-byte sniffing included in validation helper where feasible.
- **Rationale**: Supabase Storage is confirmed for both assets; public QR needs a stable URL for all
  customers, while proofs are sensitive and must stay private with short-lived admin access. 5 MiB
  fits serverless request limits and typical phone photos.
- **Alternatives considered**: Inline base64 in DB (rejected: bloat, request limits); public proofs
  bucket (rejected: privacy violation); presigned direct browser uploads for proofs (rejected for
  MVP: single multipart submission keeps validation/cleanup atomic and simpler); third-party upload
  service (rejected: out of scope).

## R9. Make Webhook Integration

- **Decision**: `MAKE_WEBHOOK_URL` server-only env. After successful order DB commit (+ proof upload),
  `POST /api/orders` awaits `sendMakeWebhook(payload)` with `AbortController` timeout 3,000 ms,
  single attempt, JSON `order.created` payload per `integrations.md` §5 (includes `trackingUrl`,
  `whatsappUrl`, `hasPaymentProof`, signed `paymentProofUrl` TTL ≤ 24 h when QR). If env empty →
  return immediately and log `make_webhook_skipped`. Any non-2xx/network/timeout/exception is caught,
  logged `make_webhook_failed` (order number/id, failure category; never full URL/token/proof URL),
  and ignored by the order flow. Response remains `201` with normal body.
- **Rationale**: Confirmed requirement: trigger on order/proof submission, optional in dev, never
  fail orders. Awaiting with a short timeout keeps serverless execution deterministic; failures are
  isolated. Aligning webhook payload with the WhatsApp URL helps Make send notifications/automations.
- **Alternatives considered**: Next.js `after()` background dispatch (viable, but awaiting ≤ 3 s
  makes tests deterministic and guarantees the request is attempted before function freeze; can be
  revisited if latency requires); retries/queue (out of scope for MVP; Make can retry by order id);
  client-side webhook (rejected: secret/exposure and unreliable).

## R10. Store Hours, Delivery Toggle/Warnings, WhatsApp Handoff

- **Decision**: Fixed `BusinessHours` constants in `src/lib/domain/hours.ts` (`09:00–12:00`,
  `16:00–21:00`, `America/La_Paz`, UTC-4; open iff `540 ≤ t < 720` or `960 ≤ t < 1260`; boundaries
  on exact minute). `isOpenNow` computed server-side using injected clock (testable). Ordering
  requires `acceptingOrders && isOpenNow`. Delivery: `deliveryEnabled` + `deliveryEnabledAt`;
  warnings computed server-side (`OUTSIDE_BUSINESS_HOURS`, `ENABLED_OVER_4_HOURS` with strict
  `> 4h`); admin layout renders `DeliveryReminderBanner` when warnings non-empty. WhatsApp: number from
  `StoreSettings.whatsappNumber` normalized `+591` + 7–8 digits; message built in `whatsapp.ts` with
  es-BO template, `encodeURIComponent`, `wa.me/{digits}?text=...`; returned as
  `OrderCreatedResponse.whatsappUrl` and shown on confirmation.
- **Rationale**: One server-side clock/timezone helper guarantees consistent open/closed and
  warning behavior across menu, checkout, admin UI, and tests. Editable WhatsApp number fulfills the
  admin requirement while keeping the customer button safe and prefilled.
- **Alternatives considered**: Client-only clock computation (rejected: device timezone/clock
  drift); storing configurable hours in DB (rejected for MVP: requirements fixed the schedule);
  browser `Intl` only (used server-side via `Intl.DateTimeFormat` with `timeZone: 'America/La_Paz'`
  for robustness).

## R11. Frontend Architecture, Accessibility, and Localization

- **Decision**: Route map: `/` (menu + store header/cart drawer), `/checkout`, `/order/[trackingToken]`,
  `/nosotros`, `/admin/login`, `/admin/orders`, `/admin/orders/[orderId]`, `/admin/menu`,
  `/admin/settings`. Server Components for initial shells/metadata where useful; client components
  for cart, polling, forms, dialogs. Shared UI primitives under `src/components/ui` using Radix
  Dialog/Select/Tabs, focus-visible rings ≥ 3:1 contrast, skip link, landmarks, labeled inputs with
  `aria-describedby`, inline error summary, `aria-live` regions for status changes/poll errors,
  reduced-motion support. Copy is centralized in `src/lib/copy/es-BO.ts` (single locale).
  Money `Intl.NumberFormat('es-BO', { style:'currency', currency:'BOB' })`;
  timestamps `Intl.DateTimeFormat('es-BO', { timeZone:'America/La_Paz', ... })`; search accent
  normalization via NFD + diacritic strip. QR panel shows QR image (from store status), exact total
  "Total a pagar: Bs X.XX", and "Ya pagué - Enviar comprobante" file input with preview/filename and
  client-side type/size pre-check.
- **Rationale**: Mirrors modules, keeps single-locale copy simple, bakes accessibility/localization
  into shared primitives, and makes QR/payment states explicit for low-bandwidth users.
- **Alternatives considered**: i18n framework (unnecessary for one locale); component library like
  MUI (heavier, theming lock-in); separate design system package (overkill for single app).

## R12. Testing Strategy

- **Decision**:
  - Unit (Vitest): domain modules with fixed clocks (money, hours boundaries, normalizers, pricing,
    order number, state machine, delivery warnings, WhatsApp message/URL).
  - API Route Handlers (Vitest node env): import `POST/GET/PATCH` handlers directly with `Request`
    objects; inject `tests/helpers/fake-supabase.ts` (in-memory tables, RPC `create_order`, storage
    fake recording uploads/deletes/signed URLs, auth fake) and fake webhook sender so tests are fast
    and deterministic without Docker. Cover every error code, proof upload/replace/cleanup, webhook
    skip/failure/success, role/auth 401/403, concurrency numbering via sequential/simulated races.
  - Contract tests: `openapi-response-validator`/Ajv validates handler JSON responses against
    `contracts/openapi.yaml` by path/method/status for all operations (public/orders/admin). Multipart
    requests validated for payload/file rules.
  - Component tests: React Testing Library + user-event + MSW for fetch mocking across menu/product,
    checkout/QR upload, confirmation/WhatsApp, tracking polling, Nosotros, admin login/board/menu/
    settings (delivery banner states, proofs, conflicts, validation).
  - E2E (Playwright): local Supabase stack (`supabase start`, `supabase db reset`, `scripts/seed.ts`),
    `next build && next start`; Make webhook pointed to local stub server (or empty for skip test).
    Specs: menu, customer-order (cash + QR proof + delivery + errors), tracking, admin-orders,
    admin-settings, admin-menu, accessibility (axe at 360 px/desktop), performance smoke. CI can run
    `supabase/setup-cli` + Docker service or a dedicated test Supabase project; documented in
    quickstart.
- **Rationale**: Fast deterministic unit/API/contract suites give strong coverage without requiring
  Docker for every run; Playwright against local Supabase proves real auth, storage, SQL transaction,
  and polling integration.
- **Alternatives considered**: All tests against hosted Supabase (rejected: slow/flaky/costly);
  only mocked E2E (rejected: wouldn't validate real RLS/SQL/auth/storage); Cypress (Playwright has
  better multi-context and axe support).

## R13. Configuration, Logging, Tooling, and Deployment

- **Decision**: `src/lib/env.ts` validates env with Zod: public `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`; server-only
  `SUPABASE_SERVICE_ROLE_KEY`, `MAKE_WEBHOOK_URL` (optional), `ADMIN_EMAILS` (optional),
  `LOG_LEVEL`, seed vars. Structured JSON server logs via a small `logEvent` helper (request id,
  event, orderNumber/orderId, status/payment, admin id, failure category) with redaction of
  passwords, tokens, service-role key, cookies, webhook URL, signed URLs, proof paths, full phone.
  `GET /api/health` returns `{status,db,time}` after a lightweight Supabase ping. Security headers via
  `next.config.ts` `headers()` (X-Content-Type-Options, Referrer-Policy, frame-ancestors, etc.) and
  middleware. In-memory rate limiter keyed by IP for admin login/order creation/tracking (best-effort
  per serverless instance; noted limitation; can move to Upstash later out of scope). Root npm
  scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:unit`, `test:api`,
  `test:contract`, `test:components`, `test:e2e`, `db:seed`, `db:reset` (`supabase db reset`). Vercel
  env vars set in project settings; `.env.local` git-ignored, `.env.example` documented.
- **Rationale**: Fails fast on misconfiguration, keeps secrets server-only, supports Vercel deploy
  and local Supabase workflow. Simple logging/rate limiting is adequate for single-branch MVP and
  avoids adding external services.
- **Alternatives considered**: Redis/Upstash rate limiting (unneeded for MVP; documented path);
  external logging SaaS (out of scope); Turborepo (single app needs none).

## Resolved Unknowns Summary

| Technical Context item | Resolution |
|------------------------|------------|
| Language/Version | TypeScript 5.x strict, Node.js 22 LTS, Next.js 15 App Router (React 19), Tailwind CSS v4 |
| Primary Dependencies | Next.js, React, Supabase JS + SSR, Zod, TanStack Query, Radix, React Hook Form, Zustand, Tailwind, lucide-react; Vitest, RTL, MSW, Playwright, axe-core, OpenAPI validator, tsx |
| Storage | Supabase PostgreSQL (SQL migrations + RPC), Supabase Auth (Admin only), Supabase Storage (`payment-qr` public, `payment-proofs` private) |
| Testing | Vitest unit + API route (fake Supabase adapter) + contract (OpenAPI validator) + RTL component; Playwright E2E on local Supabase + axe + performance smoke |
| Target Platform | Vercel (Next.js); local Node 22 + Supabase CLI; evergreen browsers mobile-first 360 px |
| Project Type | Single full-stack Next.js web application |
| Performance Goals | Menu interactive < 2 s mobile; reads p95 < 300 ms, order creation p95 < 800 ms (webhook timeout ≤ 3 s worst case); freshness ≤ 10 s polling |
| Constraints | Hours 09:00–12:00/16:00–21:00 `America/La_Paz`; delivery toggle; QR + proof upload ≤ 5 MiB; cash/QR; Make webhook optional & non-blocking; guest checkout; admin Supabase Auth; RLS; WCAG 2.1 AA; es-BO; BOB centavos |
| Scale/Scope | 1 branch, 5 modules, 5 user stories, 26 API paths / 31 operations, 10 app tables, 2 buckets, ~200 orders/day, ≤ 50 concurrent users |
