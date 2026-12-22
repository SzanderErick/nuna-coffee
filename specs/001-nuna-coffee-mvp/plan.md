# Implementation Plan: Nuna Coffee MVP — Digital Menu, Orders & Admin

**Branch**: `001-nuna-coffee-mvp` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Note**: This file is the `/speckit-plan` output; it follows `.specify/templates/plan-template.md`.

## Summary

Deliver a single-branch coffee-shop web application for Nuna Coffee (Potosí, Bolivia) as one
**Next.js (App Router) + TypeScript + Tailwind CSS** app deployed on **Vercel**, backed by
**Supabase** (PostgreSQL, Auth for Admin only, Storage for the payment QR image and payment proof
uploads) and a server-side **Make webhook** (`MAKE_WEBHOOK_URL`, optional in dev) triggered from
`POST /api/orders`.

Customers browse a live menu and store info (M1, including live open/closed status for hours
09:00–12:00 and 16:00–21:00 `America/La_Paz`, address, WhatsApp contact, delivery availability, and
"Nosotros / Perfil del Creador"), build a guest cart and place pickup or delivery orders paying cash
on pickup or by QR with a proof image upload (M2), and track orders by private link (M3). Admin
users sign in with Supabase Auth to run the live order board, review QR proofs via signed URLs,
advance/cancel orders, verify payments (M4), and manage menu, availability, store settings
(WhatsApp number, accepting orders, delivery toggle with 4-hour/outside-hours reminder banner,
single payment QR image upload/replace, creator profile) (M5). Polling (≤ 10 s) provides freshness
without WebSocket/SSE. All business rules (`FR-001`–`FR-035`, `FR-M1-01`–`FR-M5-12`) are
server-authoritative and covered by tests-first unit, contract, API-route, component, and E2E suites.

## Technical Context

**Language/Version**: TypeScript 5.x (strict, `noUncheckedIndexedAccess`), Node.js 22 LTS (Vercel
runtime), Next.js 15 App Router (React 19), Tailwind CSS v4.

**Primary Dependencies**:
- App/runtime: `next`, `react`, `react-dom`, `tailwindcss`, `@tailwindcss/postcss`, `zod`,
  `@supabase/supabase-js`, `@supabase/ssr`.
- UI/data: `@tanstack/react-query`, `@radix-ui/react-dialog`, `@radix-ui/react-select`,
  `@radix-ui/react-tabs`, `react-hook-form`, `@hookform/resolvers`, `zustand` (persisted cart),
  `lucide-react`.
- Tooling/tests: ESLint (`eslint-config-next`) + Prettier, Vitest + jsdom, React Testing Library +
  user-event, MSW, `@playwright/test`, `@axe-core/playwright`, `@apidevtools/swagger-parser`,
  `openapi-response-validator`, `tsx` (seed script), Supabase CLI (local stack, dev dependency or
  global).

**Storage**:
- Supabase PostgreSQL (tables in `data-model.md`), migrations in `supabase/migrations/0001_init.sql`
  (tables, indexes, CHECKs, enums, RLS enabled with no anon policies, `create_order` RPC/transaction,
  storage buckets + storage policies).
- Supabase Auth (email/password, Admin only; public sign-up disabled; optional `ADMIN_EMAILS`
  allowlist; sessions via `@supabase/ssr` cookies).
- Supabase Storage: bucket `payment-qr` (public read, single current QR image) and bucket
  `payment-proofs` (private; admin signed URLs TTL ≤ 600 s; uploads server-side with service role).

**Testing**: Vitest unit tests (money/hours/time/normalizers/pricing/order-number/state-machine/
delivery-warnings/whatsapp); API Route Handler tests importing `route.ts` handlers with an injected
in-memory fake Supabase adapter (`tests/helpers/fake-supabase.ts`) and a fake Make webhook sender;
contract tests validating real handler responses against `contracts/openapi.yaml` via
`openapi-response-validator`/Ajv; React Testing Library + MSW component tests; Playwright E2E
running against local Supabase (`supabase start` + `supabase db reset` + seeded data) and a local
Make webhook receiver/stub, plus axe-core accessibility scans. Tests-first is mandatory per
constitution Principle II.

**Target Platform**: Vercel (Next.js App Router, Node.js runtime route handlers) with Supabase
managed PostgreSQL/Auth/Storage; local development on macOS/Linux with Node 22 + Supabase CLI
(Docker); modern evergreen browsers, mobile-first from 360 px.

**Project Type**: Single Next.js full-stack web application (`src/app`, `src/modules`, `src/lib`,
`supabase/`, `scripts/`, `tests/`, `e2e/`).

**Performance Goals**: Menu interactive < 2 s on simulated mobile connection (95th percentile); API
p95 < 300 ms for menu/store/tracking reads and < 800 ms for order creation excluding external
webhook latency (when `MAKE_WEBHOOK_URL` is set, the post-commit call is bounded by a 3 s timeout;
UI disables submit while pending); polling interval 5 s (visible target ≤ 10 s); ~200 orders/day;
≤ 50 concurrent users.

**Constraints**: Money as integer centavos (`BOB`, `Bs 0.00`), tax-inclusive; UI copy Spanish
(`es-BO`); business timezone `America/La_Paz` (UTC-4) with fixed hours `09:00–12:00` and
`16:00–21:00`; ordering requires `acceptingOrders = true` AND `isOpenNow = true`; delivery requires
`deliveryEnabled = true`; QR requires configured QR image + valid proof image (JPEG/PNG/WebP,
1 byte–5 MiB); guest checkout only (NO customer accounts/passwords); admin via Supabase Auth only;
service-role key and `MAKE_WEBHOOK_URL` server-only; Make webhook optional in dev and never fails an
order; polling only; WCAG 2.1 AA; strict validation; rate limits on auth/order/tracking/uploads.
Uploads ≤ 5 MiB stay within Vercel/Next route-handler multipart limits.

**Scale/Scope**: One branch, five modules, five prioritized user stories, 26 OpenAPI paths / 31
operations, 10 application tables + Supabase Auth + 2 Storage buckets, single Next.js app.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Pre-Phase 0 Gate

| Principle | Gate question | Result | Evidence |
|-----------|---------------|--------|----------|
| I. Modular, Contract-Driven Architecture | Are capabilities split into vertical modules inside the Next.js app with explicit contract boundaries and server-only isolation? | **PASS** | Module map + boundaries in `spec.md` and `modules/README.md`; `src/modules/*` mirrors M1–M5; contract authored in Phase 1; server-only Supabase under `src/lib/supabase` + `src/app/api`. |
| II. Verification First | Does every story phase define tests written before implementation across unit/contract/route/component/E2E? | **PASS** | Plan mandates tests-first in every story phase; `tasks.md` places failing tests before implementation per story; Playwright + axe + contract validator included. |
| III. Server-Authoritative Business Rules | Are pricing, hours, delivery toggle, QR/proof gating, order numbering/snapshots, transitions, and webhook non-blocking enforced server-side atomically? | **PASS** | `research.md` R2–R7; `data-model.md` constraints/storage/RPC; `contracts/order-lifecycle.md` + `contracts/integrations.md` define exact rules and failure semantics. |
| IV. Security and Privacy by Default | Admin-only Supabase Auth, no customer accounts, RLS deny-by-default, service-role server-only, signed proof URLs, public QR only, rate limits, validation, secrets handling? | **PASS** | `research.md` R7/R8/R10; `data-model.md` RLS/storage; `contracts/integrations.md` §3–§4; public tracking excludes PII/proof URLs; `.env` git-ignored. |
| V. Mobile-First, Accessible, Local-First Experience | 360 px, WCAG 2.1 AA, es-BO, BOB, `America/La_Paz`, Potosí address/hours, WhatsApp button, Nosotros/Creator, explicit states? | **PASS** | Spec FR-004/FR-016/FR-035, modules M1/M2/M5, `research.md` R9/R10, quickstart scenarios, axe/Playwright tasks. |
| VI. MVP Simplicity and YAGNI | Scope limited to confirmed MVP with Next.js + Supabase + Vercel + optional Make webhook + polling? | **PASS** | Spec out-of-scope via FR list/Assumptions; stack fixed in constitution; no payments API, delivery routing, customer accounts, loyalty, WebSockets. |

**Gate result**: PASS — no violations, Complexity Tracking empty. Proceeding to Phase 0.

### Post-Phase 1 Design Re-Check

| Principle | Re-check after research, data model, contracts, quickstart | Result |
|-----------|------------------------------------------------------------|--------|
| I. Modular, Contract-Driven | OpenAPI 3.1 (26 paths / 31 operations / 54 schemas) + `integrations.md`; single Next.js tree with module folders and server-only Supabase boundary; contract tests bind implementation to spec. | **PASS** |
| II. Verification First | Test layout covers unit, API route, contract, component, E2E, accessibility; tasks.md orders tests before implementation per story. | **PASS** |
| III. Server-Authoritative | `data-model.md` invariants (hours, delivery warnings, pricing, snapshots, counters, state machine, proof metadata) + `order-lifecycle.md` transactional order creation/upload/webhook steps + dedicated tests. | **PASS** |
| IV. Security & Privacy | Supabase Auth admin-only + optional allowlist; RLS deny-by-default; service-role server-only; private proofs with ≤600 s signed URLs; public QR bucket only; rate limits; no PII/proof in public responses. | **PASS** |
| V. Mobile-First, Accessible, Local-First | Shared `money.ts`/`time.ts`/`hours.ts`/`whatsapp.ts`, Radix primitives, skip link/live regions, axe E2E at 360 px, es-BO copy, Nosotros/Creator page, WhatsApp handoff. | **PASS** |
| VI. Simplicity & YAGNI | Single Next.js app on Vercel + Supabase managed services; Make webhook optional env; SQLite/Fastify/Drizzle/Vite removed; polling only; Complexity Tracking empty. | **PASS** |

**Post-design gate result**: PASS — no violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-nuna-coffee-mvp/
├── spec.md                        # Umbrella MVP specification (US1–US5, FR-001–FR-035)
├── modules/
│   ├── README.md                  # Module map, boundaries, traceability
│   ├── 01-menu-catalog.md         # M1 — Digital Menu & Storefront (+ Nosotros/Creator)
│   ├── 02-cart-ordering.md        # M2 — Cart, Checkout, Payments, Webhook, WhatsApp
│   ├── 03-order-tracking.md       # M3 — Customer Order Tracking
│   ├── 04-staff-order-board.md    # M4 — Admin Order Board + Supabase Auth (Admin only)
│   └── 05-store-admin.md          # M5 — Store & Menu Administration (+ delivery toggle, QR upload)
├── checklists/
│   └── requirements.md            # Spec quality validation
├── plan.md                        # This file (/speckit-plan output)
├── research.md                    # Phase 0 decisions (R1–R13)
├── data-model.md                  # Phase 1 tables, constraints, RLS, storage, state machine
├── contracts/
│   ├── openapi.yaml               # REST API contract (OpenAPI 3.1, 26 paths / 31 operations)
│   ├── order-lifecycle.md         # State machine, order creation, pricing, errors, roles
│   └── integrations.md            # Hours, delivery warnings, Supabase Auth/Storage, Make, WhatsApp
├── quickstart.md                  # Phase 1 validation/run guide
└── tasks.md                       # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
package.json                       # Next.js app scripts (dev, build, start, lint, typecheck, test, test:e2e, db:seed)
next.config.ts
tsconfig.json
postcss.config.mjs                 # Tailwind CSS v4 PostCSS plugin
eslint.config.mjs
.prettierrc
vitest.config.ts                   # jsdom + React plugin; unit/api/contract/component projects
playwright.config.ts               # E2E against local Supabase + seeded data + Make stub
.env.example                       # documented in quickstart/integrations
.gitignore                         # node_modules, .next, out, coverage, .env*, test-results, playwright-report, supabase/.temp

src/
├── middleware.ts                  # refreshes Supabase SSR session cookies; guards /admin routes
├── app/
│   ├── layout.tsx                 # root layout, fonts, providers, skip link
│   ├── providers.tsx              # TanStack QueryClient + live-region/toast providers
│   ├── not-found.tsx              # accessible 404 page
│   ├── globals.css                # Tailwind import + design tokens (colors, focus ring, contrast)
│   ├── page.tsx                   # public menu/storefront (/)
│   ├── checkout/page.tsx          # guest checkout + cart review + confirmation
│   ├── order/[trackingToken]/page.tsx  # customer tracking
│   ├── nosotros/page.tsx          # Nosotros / Perfil del Creador
│   ├── admin/
│   │   ├── login/page.tsx         # Supabase Auth admin login
│   │   └── (protected)/
│   │       ├── layout.tsx         # server-side admin guard + AdminLayout with DeliveryReminderBanner
│   │       ├── orders/page.tsx    # admin order board
│   │       ├── orders/[orderId]/page.tsx
│   │       ├── menu/page.tsx
│   │       └── settings/page.tsx
│   └── api/
│       ├── health/route.ts
│       ├── menu/route.ts
│       ├── store/status/route.ts
│       ├── products/[slug]/route.ts
│       ├── orders/route.ts        # POST multipart order + proof upload + Make webhook
│       ├── orders/[trackingToken]/route.ts
│       ├── [...slug]/route.ts     # catch-all JSON 404 NOT_FOUND envelope for unknown /api routes
│       └── admin/
│           ├── auth/login/route.ts, logout/route.ts, me/route.ts
│           ├── orders/route.ts
│           ├── orders/[orderId]/route.ts
│           ├── orders/[orderId]/status/route.ts
│           ├── orders/[orderId]/payment/route.ts
│           ├── menu/route.ts
│           ├── menu/categories/route.ts, [categoryId]/route.ts
│           ├── menu/products/route.ts, [productId]/route.ts,
│           │   [productId]/availability/route.ts, [productId]/option-groups/route.ts
│           ├── menu/option-groups/[groupId]/route.ts, [groupId]/options/route.ts
│           ├── menu/options/[optionId]/route.ts, [optionId]/availability/route.ts
│           ├── settings/route.ts
│           └── payment-qr/route.ts
├── components/ui/                 # Button, Badge, Dialog, Select, Field, Skeleton, EmptyState,
│                                  # ErrorState, PollingNotice, StatusBadge, Money
├── modules/
│   ├── catalog/                   # catalog.service.ts (server), catalog.api.ts, catalog.hooks.ts,
│   │                              # components: MenuPage, StoreHeader, StoreStatusBanner, CategoryTabs,
│   │                              # SearchBar, ProductCard, ProductDetailDialog, OptionGroupSelector
│   ├── about/                     # components: AboutPage, CreatorProfileSection
│   ├── cart/                      # cart.store.ts (Zustand persisted nuna.cart.v1), cart.logic.ts,
│   │                              # components: CartDrawer, CartLineItem, CartSummary, QuantityStepper
│   ├── ordering/                  # ordering.schemas.ts, orders.repository.ts, orders.service.ts (server),
│   │                              # ordering.api.ts, ordering.hooks.ts, components: CheckoutPage,
│   │                              # CheckoutForm, PaymentMethodSelector, QrPaymentPanel, ProofUpload,
│   │                              # OrderConfirmation, WhatsAppButton
│   ├── tracking/                  # tracking.api.ts, tracking.hooks.ts, components: TrackingPage,
│   │                              # StatusTimeline, OrderSummaryCard
│   ├── admin-auth/                # auth.api.ts, auth.hooks.ts, components: AdminLoginPage
│   ├── admin-shell/               # components: AdminLayout, AdminNav, DeliveryReminderBanner
│   ├── admin-orders/              # admin-orders.schemas.ts, admin-orders.service.ts (server),
│   │                              # admin-orders.api.ts, admin-orders.hooks.ts, components: OrderBoardPage,
│   │                              # OrderCard, StatusActions, CancelOrderDialog, PaymentToggle,
│   │                              # OrderDetailPage, ProofViewer
│   ├── admin-menu/                # admin-menu.schemas.ts, admin-menu.service.ts (server),
│   │                              # admin-menu.api.ts, admin-menu.hooks.ts, priceInput.ts,
│   │                              # components: AdminMenuPage, CategoryForm, ProductForm,
│   │                              # OptionGroupForm, OptionForm, AvailabilityToggle
│   └── admin-settings/            # admin-settings.schemas.ts, admin-settings.service.ts (server),
│                                  # admin-settings.api.ts, admin-settings.hooks.ts, components:
│                                  # AdminSettingsPage, StoreSettingsForm, DeliveryToggle,
│                                  # PaymentQrUpload, CreatorProfileForm
└── lib/
    ├── env.ts                     # Zod-validated env accessors (public vs server-only)
    ├── copy/es-BO.ts              # centralized es-BO UI copy, labels, messages
    ├── hooks/
    │   ├── useNow.ts              # ticking clock for elapsed time/status
    │   └── useVisibilityRefetch.ts
    ├── supabase/
    │   ├── client.ts              # browser client (anon key only)
    │   ├── server.ts              # server client bound to cookies (@supabase/ssr)
    │   ├── admin.ts               # service-role server-only client (never imported by client)
    │   ├── middleware.ts          # SSR session refresh helper
    │   ├── storage.ts             # upload QR/proof, delete proof, create signed URLs
    │   └── types.ts               # DB row/types used by services (hand-written or generated)
    ├── domain/
    │   ├── money.ts               # centavos math/parse/format
    │   ├── time.ts                # UTC <-> America/La_Paz helpers
    │   ├── hours.ts               # fixed address/hours, isOpenNow, orderingAvailable, BusinessHours
    │   ├── normalizers.ts         # phone, WhatsApp digits, slug, email, trimmed text
    │   ├── ids.ts                 # UUID v4 + base64url tracking token/proof uuid
    │   ├── errors.ts              # AppError + ErrorCode -> status/message map
    │   ├── pricing.ts             # unit/line/total calculation
    │   ├── order-number.ts        # business date + N-YYYYMMDD-NNN formatting
    │   ├── state-machine.ts       # order transitions + cancel reason guard + payment guards
    │   ├── delivery-warnings.ts   # deliveryEnabledAt rules + warning codes
    │   └── whatsapp.ts            # prefilled es-BO message + wa.me URL builder
    └── api/
        ├── client.ts              # browser fetch wrapper + ApiError (client-safe)
        ├── response.ts            # jsonOk/jsonError helpers + ErrorResponse envelope
        ├── auth.ts                # requireAdmin(request) -> Supabase user (401/403)
        ├── validation.ts          # Zod parse helpers + multipart payload/file parsing
        ├── rate-limit.ts          # in-memory per-IP limiter (login/orders/tracking/uploads)
        └── webhook.ts             # sendMakeWebhook(payload, env) with timeout + safe logging

supabase/
├── migrations/
│   └── 0001_init.sql              # tables, enums, indexes, CHECKs, RLS, storage buckets/policies,
│                                  # create_order RPC/transaction, updated_at triggers
└── seed.sql                       # optional local seed hook (scripts/seed.ts is canonical idempotent seed)

scripts/
└── seed.ts                        # idempotent seed: categories/products/options, store_settings,
                                   # local Supabase Auth admin user (service-role admin API)

tests/
├── setup.ts
├── helpers/
│   ├── fake-supabase.ts           # in-memory Supabase adapter + fake storage + fake webhook sender
│   └── fixtures.ts                # menu/store/settings/order/admin fixtures + fixed clocks
├── unit/
│   ├── money.test.ts
│   ├── hours.test.ts              # 09:00–12:00 / 16:00–21:00 boundary matrix in America/La_Paz
│   ├── normalizers.test.ts
│   ├── api-client.test.ts
│   ├── pricing.test.ts
│   ├── order-number.test.ts
│   ├── state-machine.test.ts
│   ├── delivery-warnings.test.ts  # outside hours, >4h, exactly 4h, both, OFF, idempotent ON
│   ├── whatsapp.test.ts           # template, encoding, number digits
│   ├── price-input.test.ts        # Bs decimal input <-> centavos
│   ├── cart-logic.test.ts
│   └── cart-store.test.ts
├── api/
│   ├── health.test.ts
│   ├── seed.test.ts
│   ├── menu.test.ts
│   ├── orders-create.test.ts      # cash/QR, proof upload, closed hours, delivery OFF, QR missing,
│   │                              # proof errors, tamper, concurrency/numbering
│   ├── webhook.test.ts            # Make webhook skip/timeout/failure/payload
│   ├── orders-tracking.test.ts
│   ├── admin-auth.test.ts
│   ├── admin-orders.test.ts
│   ├── admin-menu.test.ts
│   ├── admin-settings.test.ts     # whatsapp, acceptingOrders, delivery toggle/warnings, creator
│   ├── payment-qr.test.ts         # upload/replace/invalid/storage failure
│   └── observability.test.ts      # structured log events + redaction
├── contract/
│   ├── contract-validator.ts      # loads openapi.yaml, validates responses by method/path/status
│   ├── public.contract.test.ts
│   ├── orders.contract.test.ts
│   └── admin.contract.test.ts
└── components/
    ├── ui-primitives.test.tsx
    ├── app-shell.test.tsx
    ├── menu-page.test.tsx
    ├── product-detail.test.tsx
    ├── checkout-form.test.tsx    # QR panel, proof upload, delivery toggle, errors, pending state
    ├── order-confirmation.test.tsx  # WhatsApp button, tracking link, payment status
    ├── tracking-page.test.tsx
    ├── about-page.test.tsx       # Nosotros / Perfil del Creador
    ├── admin-login.test.tsx
    ├── order-board.test.tsx      # cards, filters, proof action, polling state, conflict, payment
    ├── admin-menu.test.tsx
    └── admin-settings.test.tsx   # delivery banner, QR upload, WhatsApp, creator, validation

e2e/
├── fixtures.ts                    # seed/reset helpers, admin login helper, direct status helper (US3)
├── menu.spec.ts                   # US1 browse/search/config/hours/agotado/Nosotros + axe at 360 px
├── customer-order.spec.ts         # US2 pickup cash, QR with proof, delivery, closed/delivery OFF, WhatsApp
├── tracking.spec.ts               # US3 live update, payment labels, cancel, not-found, offline + axe
├── admin-orders.spec.ts           # US4 login, board, proof viewer, transitions, pay, cancel, conflict
├── admin-settings.spec.ts         # US5 WhatsApp, delivery toggle + banner, QR upload/replace
├── admin-menu.spec.ts             # US5 menu CRUD/archive/availability/creator -> public effects
├── accessibility.spec.ts          # cross-flow axe scans at 360 px + desktop + keyboard checks
└── performance.spec.ts            # menu load budget + API latency smoke checks
```

**Structure Decision**: Single Next.js App Router project at repository root (`src/app` routes and
API Route Handlers, `src/modules/*` vertical feature modules, `src/lib/*` shared domain/server
utilities, `supabase/*` SQL migrations, `tests/*` Vitest suites, `e2e/*` Playwright suites). No
separate backend/frontend packages; Vercel builds the Next.js app directly. Server-only code
(`src/lib/supabase/admin.ts`, webhook sender, service-role storage helpers, SQL) is isolated from
client components and verified by lint/import rules and tests. Contract tests in `tests/contract`
load the OpenAPI file directly from this feature directory.

## Implementation Phases (handoff to `/speckit-tasks`)

- **Phase 0 (research)**: complete — [research.md](./research.md) R1–R13.
- **Phase 1 (design)**: complete — [data-model.md](./data-model.md),
  [contracts/openapi.yaml](./contracts/openapi.yaml),
  [contracts/order-lifecycle.md](./contracts/order-lifecycle.md),
  [contracts/integrations.md](./contracts/integrations.md), [quickstart.md](./quickstart.md).
- **Phase 2 (tasks)**: `/speckit-tasks` generates `tasks.md`: Setup → Foundational (Supabase
  migrations/storage/RLS, domain kernel, Next app shell, env, admin auth, test harness) → US1 → US2
  → US3 → US4 → US5 → Polish.
- **Implementation slices**: US1 + US2 form the MVP revenue loop (including QR/proof, webhook,
  WhatsApp); US3 unlocks customer self-service; US4 enables shop operation and payment verification;
  US5 completes self-service management (delivery toggle/warnings, QR upload, WhatsApp/creator).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — (none) | No constitution violations; all six principles pass pre-Phase 0 and post-Phase 1. | — |
