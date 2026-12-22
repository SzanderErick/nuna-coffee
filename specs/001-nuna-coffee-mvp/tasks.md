---
description: "Task list for Nuna Coffee MVP implementation (Next.js + Supabase + Vercel)"
---

# Tasks: Nuna Coffee MVP — Digital Menu, Orders & Admin

**Input**: Design documents from `specs/001-nuna-coffee-mvp/`

**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required for user stories), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/openapi.yaml](./contracts/openapi.yaml), [contracts/order-lifecycle.md](./contracts/order-lifecycle.md), [contracts/integrations.md](./contracts/integrations.md), [quickstart.md](./quickstart.md)

**Tests**: Tests are REQUIRED by constitution Principle II (Verification First). Every user story phase starts with failing tests (unit, contract, API route, component) before implementation, plus E2E coverage.

**Organization**: Tasks are grouped by user story (US1–US5 from `spec.md`, mapped to modules M1–M5). Setup and Foundational phases carry no story label; story phases carry `[USn]`; Polish carries no story label.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: Which user story this task belongs to (`[US1]`–`[US5]`)
- Every task includes exact file paths; implementation tasks cite canonical field constraints as `data-model.md` `Entity.field` and integration rules from `contracts/integrations.md`

## Path Conventions

- **Single Next.js app** (per plan.md): `src/app/` (pages + API Route Handlers), `src/modules/` (feature modules), `src/lib/` (domain/server/shared helpers), `src/components/ui/`, `supabase/migrations/`, `scripts/seed.ts`, `tests/`, `e2e/`
- **Contract sources of truth**: `specs/001-nuna-coffee-mvp/contracts/openapi.yaml` (26 paths / 31 operations), `contracts/order-lifecycle.md`, `contracts/integrations.md`
- **No application source exists yet**; all tasks below are pending `/speckit-implement`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Next.js project initialization, tooling, test runners, Supabase CLI config

- [X] T001 Initialize Next.js (App Router) TypeScript + Tailwind project root: `package.json` (scripts `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:unit`, `test:api`, `test:contract`, `test:components`, `test:e2e`, `db:seed`, `db:reset`; dependencies Next.js 15, React 19, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `@tanstack/react-query`, Radix Dialog/Select/Tabs, `react-hook-form`, `@hookform/resolvers`, `zustand`, `lucide-react`, Tailwind CSS v4; dev deps Vitest, jsdom, Testing Library, MSW, Playwright, axe-core, OpenAPI validator, `tsx`), `next.config.ts` (security headers, images), `tsconfig.json` (strict, `noUncheckedIndexedAccess`, `@/*` path alias), `postcss.config.mjs`, `eslint.config.mjs`, `.prettierrc`, `.gitignore` (`node_modules`, `.next`, `out`, `coverage`, `.env*`, `!.env.example`, `test-results`, `playwright-report`, `supabase/.temp`), `.env.example` (all variables from `contracts/integrations.md` §7)
- [X] T002 [P] Create Tailwind entry stylesheet and design tokens in `src/app/globals.css` (Nuna palette, AA contrast, visible focus ring, reduced-motion support, mobile-first base) and root `src/app/layout.tsx` (html lang `es-BO`, skip link, metadata "Nuna Coffee", providers placeholder)
- [X] T003 [P] Create Vitest configuration `vitest.config.ts` (jsdom environment, React plugin, `@/` alias, setup file `tests/setup.ts` with jest-dom) and `tests/setup.ts`
- [X] T004 [P] Create Playwright configuration `playwright.config.ts` (chromium project, 360 px mobile project, `webServer` builds/runs Next.js against local Supabase env with seeded DB and a local Make webhook stub server or empty URL, baseURL `http://localhost:3000`)
- [X] T005 [P] Create Supabase CLI local config `supabase/config.toml` (project id, local API/DB/Studio ports, Auth email signups disabled, Storage bucket limits) and `supabase/seed.sql` placeholder hook documented as non-canonical (canonical seed is `scripts/seed.ts`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Domain kernel, SQL schema/storage/RLS, Supabase clients, admin auth, shared UI/API client, app shell, and test harness required before any user story

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Backend / Shared Foundation

- [X] T006 [P] Write failing unit tests for the domain kernel: `tests/unit/money.test.ts` (centavos math, Bs parsing/formatting), `tests/unit/hours.test.ts` (fixed address, business hours `09:00–12:00`/`16:00–21:00`, `isOpenNow` boundary matrix `08:59`/`09:00`/`11:59`/`12:00`/`15:59`/`16:00`/`20:59`/`21:00`/`22:00` in `America/La_Paz`, `orderingAvailable`), `tests/unit/normalizers.test.ts` (phone/WhatsApp normalization to `+591` + 7–8 digits, `wa.me` digits, accent-stripped slug, lowercase email) — tests FIRST
- [X] T007 [P] Build test harness: `tests/helpers/fake-supabase.ts` (in-memory tables for all entities, `create_order` RPC simulation with atomic counter and injected clock, storage fake recording uploads/deletes/signed URLs/TTLs, auth fake, failure injection), `tests/helpers/fixtures.ts` (fixed clocks, seeded menu with accented "Café del Día", unavailable product/option, SINGLE/MULTI groups, store settings incl. WhatsApp number/delivery flags/QR URL, admin fixture, order fixtures)
- [X] T008 [P] Implement OpenAPI contract test validator in `tests/contract/contract-validator.ts` (loads `specs/001-nuna-coffee-mvp/contracts/openapi.yaml` via `@apidevtools/swagger-parser`; validates response status/body per method/path with `openapi-response-validator`; helper for validating `OrderCreatePayload` JSON part and multipart error responses)
- [X] T009 [P] Implement domain kernel files: `src/lib/domain/money.ts` (centavos helpers + `Bs 0.00` formatter), `src/lib/domain/time.ts` (UTC ↔ `America/La_Paz` helpers), `src/lib/domain/hours.ts` (fixed `ADDRESS`, `HOURS`, `isOpenNow`, `orderingAvailable`, `BusinessHours` object), `src/lib/domain/normalizers.ts` (`Order.customerPhone` normalization to `^\+591\d{7,8}$`, WhatsApp digits for `StoreSettings.whatsappNumber`, slug rule for `Category.slug`/`Product.slug`, email normalization for admin, text trim rules), `src/lib/domain/ids.ts` (UUID v4 + 32-char base64url tracking token/proof uuid), `src/lib/domain/errors.ts` (all ErrorCode values + HTTP status + es-BO default messages)
- [X] T010 [P] Write failing API/server helper tests in `tests/api/health.test.ts`: `GET /api/health` shape (`HealthResponse`), unknown `/api/*` route → `404 NOT_FOUND` envelope, response helper error mapping, `requireAdmin` unauthenticated → `401 UNAUTHENTICATED`, allowlist mismatch → `403 FORBIDDEN`, rate-limit helper behavior
- [X] T011 [P] Implement base server helpers: `src/lib/env.ts` (Zod-validated env: public `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY`/`SITE_URL`; server-only `SUPABASE_SERVICE_ROLE_KEY` min length, optional `MAKE_WEBHOOK_URL`, optional `ADMIN_EMAILS`, `LOG_LEVEL`), `src/lib/api/response.ts` (`jsonOk`/`jsonError`/`AppError` mapping to `ErrorResponse`), `src/lib/api/validation.ts` (Zod parse for JSON/query/params + multipart payload/file helpers), `src/lib/api/rate-limit.ts` (in-memory per-IP limiter with configurable windows for health tests/login/orders/tracking)
- [X] T012 Implement Supabase SQL migration `supabase/migrations/0001_init.sql` (enums, tables, indexes, CHECK constraints, updated_at triggers, RLS enabled with NO anon/authenticated table policies, storage buckets/policies, `create_order` RPC/transaction, conditional status transition support) per `data-model.md`: Category (`data-model.md` `Category.id`, `Category.name`, `Category.slug`, `Category.displayOrder`, `Category.isActive`, `Category.createdAt`, `Category.updatedAt`); Product (`Product.id`, `Product.categoryId`, `Product.name`, `Product.slug`, `Product.description`, `Product.basePriceCents`, `Product.imageUrl`, `Product.displayOrder`, `Product.isAvailable`, `Product.isActive`, `Product.createdAt`, `Product.updatedAt`); OptionGroup (`OptionGroup.id`, `OptionGroup.productId`, `OptionGroup.name`, `OptionGroup.selectionType`, `OptionGroup.isRequired`, `OptionGroup.minSelections`, `OptionGroup.maxSelections`, `OptionGroup.displayOrder`, `OptionGroup.isActive`, `OptionGroup.createdAt`, `OptionGroup.updatedAt`); Option (`Option.id`, `Option.optionGroupId`, `Option.name`, `Option.priceDeltaCents`, `Option.isDefault`, `Option.isAvailable`, `Option.isActive`, `Option.displayOrder`, `Option.createdAt`, `Option.updatedAt`); StoreSettings (`StoreSettings.id`, `StoreSettings.storeName`, `StoreSettings.address`, `StoreSettings.whatsappNumber`, `StoreSettings.acceptingOrders`, `StoreSettings.deliveryEnabled`, `StoreSettings.deliveryEnabledAt`, `StoreSettings.paymentQrImagePath`, `StoreSettings.paymentQrImageUrl`, `StoreSettings.paymentQrUpdatedAt`, `StoreSettings.creatorName`, `StoreSettings.creatorBio`, `StoreSettings.updatedAt`, `StoreSettings.updatedByAuthUserId`); Order (`Order.id`, `Order.orderNumber`, `Order.trackingToken`, `Order.customerName`, `Order.customerPhone`, `Order.fulfillmentType`, `Order.pickupTime`, `Order.deliveryReference`, `Order.notes`, `Order.status`, `Order.paymentMethod`, `Order.paymentStatus`, `Order.currency`, `Order.subtotalCents`, `Order.totalCents`, `Order.paymentProofPath`, `Order.paymentProofMimeType`, `Order.paymentProofSizeBytes`, `Order.paymentProofUploadedAt`, `Order.createdAt`, `Order.updatedAt`, `Order.statusUpdatedAt`); OrderCounter (`OrderCounter.dateKey`, `OrderCounter.lastNumber`, `OrderCounter.updatedAt`); OrderItem (`OrderItem.id`, `OrderItem.orderId`, `OrderItem.productId`, `OrderItem.productName`, `OrderItem.unitPriceCents`, `OrderItem.quantity`, `OrderItem.lineTotalCents`, `OrderItem.notes`, `OrderItem.createdAt`); OrderItemOption (`OrderItemOption.id`, `OrderItemOption.orderItemId`, `OrderItemOption.optionId`, `OrderItemOption.optionName`, `OrderItemOption.priceDeltaCents`); OrderStatusEvent (`OrderStatusEvent.id`, `OrderStatusEvent.orderId`, `OrderStatusEvent.fromStatus`, `OrderStatusEvent.toStatus`, `OrderStatusEvent.reason`, `OrderStatusEvent.changedByAuthUserId`, `OrderStatusEvent.changedByEmail`, `OrderStatusEvent.createdAt`); plus storage bucket rows for `payment-qr` (public) and `payment-proofs` (private), unique indexes on category/product slugs/orderNumber/trackingToken, partial unique index one default option per group, display-order indexes, and `create_order` atomic counter/order/items/events transaction per `contracts/order-lifecycle.md` §3
- [X] T013 [P] Implement Supabase clients and server-only storage helpers: `src/lib/supabase/client.ts` (browser anon client), `src/lib/supabase/server.ts` (cookie-bound server client via `@supabase/ssr`), `src/lib/supabase/admin.ts` (service-role server-only client with import guard), `src/lib/supabase/middleware.ts` + `src/middleware.ts` (SSR session cookie refresh + `/admin` page guard redirect to `/admin/login?next=...`), `src/lib/supabase/storage.ts` (upload QR/proof, replace QR, delete proof best-effort, signed URL ≤600 s), `src/lib/supabase/types.ts` (DB row types for all tables/enums)
- [X] T014 Implement admin auth guard helper and system API routes: `src/lib/api/auth.ts` (`requireAdmin` using cookie-bound Supabase `auth.getUser()` + optional `ADMIN_EMAILS` allowlist), `src/app/api/health/route.ts` (lightweight Supabase ping → `HealthResponse`), `src/app/api/[...slug]/route.ts` (catch-all JSON `404 NOT_FOUND` envelope for unknown `/api/*`)
- [X] T015 [P] Write failing seed test `tests/api/seed.test.ts`: seeded categories/products (incl. accented "Café del Día", unavailable product/option, SINGLE and MULTI groups, product without options), singleton `StoreSettings` (storeName, address, whatsappNumber, acceptingOrders, deliveryEnabled, deliveryEnabledAt null, creatorName/Bio), local admin creation via Supabase Auth admin API (mocked), idempotency on second run (no duplicates/order data untouched) — tests FIRST
- [X] T016 Implement idempotent seed script `scripts/seed.ts` per `data-model.md` §Seed Data: upsert categories/products/options by slug, upsert singleton `StoreSettings` (`StoreSettings.storeName`, `StoreSettings.address`, `StoreSettings.whatsappNumber`, `StoreSettings.acceptingOrders`, `StoreSettings.deliveryEnabled`, `StoreSettings.deliveryEnabledAt`, `StoreSettings.paymentQrImagePath`, `StoreSettings.paymentQrImageUrl`, `StoreSettings.paymentQrUpdatedAt`, `StoreSettings.creatorName`, `StoreSettings.creatorBio`), create/update local admin in Supabase Auth using `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`; expose `npm run db:seed`
- [X] T017 [P] Write failing admin auth tests `tests/api/admin-auth.test.ts`: `POST /api/admin/auth/login` success sets Supabase SSR cookies and returns `AdminMe {id,email}`; wrong credentials → generic `401 INVALID_CREDENTIALS`; rate limit 10/min → `429`; `GET /api/admin/auth/me` 200/401/403 allowlist; `POST /api/admin/auth/logout` clears cookies `204`; no sign-up endpoint; customer flows never authenticate
- [X] T018 Implement admin auth routes: `src/app/api/admin/auth/login/route.ts` (Zod validation, Supabase `signInWithPassword` via `@supabase/ssr` server client, cookie set, rate limit), `src/app/api/admin/auth/logout/route.ts` (`signOut`, clear cookies), `src/app/api/admin/auth/me/route.ts` (`requireAdmin` → `{id,email}`); never expose service-role key or tokens

### Frontend Foundation

- [X] T019 [P] Write failing frontend shared tests: `tests/unit/api-client.test.ts` (fetch wrapper, `credentials: 'include'`, `ApiError` mapping from `ErrorResponse` envelope, code→es-BO message fallback), `tests/components/ui-primitives.test.tsx` (accessible Button/Dialog/Select/Field error wiring/StatusBadge labels for order/payment/delivery states/EmptyState/ErrorState/PollingNotice)
- [X] T020 [P] Implement centralized es-BO copy and browser API client: `src/lib/copy/es-BO.ts` (all labels: status `RECEIVED`→"Recibido", `PREPARING`→"En preparación", `READY`→"Listo", `COMPLETED`→"Completado", `CANCELLED`→"Cancelado"; payment `UNPAID`→"Pendiente de pago", `PAYMENT_SUBMITTED`→"Comprobante enviado", `PAID`→"Pagado"; payment methods; fulfillment labels; action labels; delivery warning texts; QR panel text "Ya pagué - Enviar comprobante"; WhatsApp button labels), `src/lib/api/client.ts` (typed fetch JSON helper, `ApiError` class, credentials include)
- [X] T021 [P] Implement shared accessible UI primitives and hooks: `src/components/ui/Button.tsx`, `Badge.tsx`, `Dialog.tsx` (Radix), `Select.tsx` (Radix), `Field.tsx` (label + input + `aria-describedby` error), `Skeleton.tsx`, `EmptyState.tsx`, `ErrorState.tsx`, `PollingNotice.tsx`, `StatusBadge.tsx`, `Money.tsx`, and `src/lib/hooks/useNow.ts`, `src/lib/hooks/useVisibilityRefetch.ts`
- [X] T022 Write failing app-shell smoke test `tests/components/app-shell.test.tsx`: skip link, landmarks/header/footer, provider render, route placeholders for `/`, `/checkout`, `/order/[trackingToken]`, `/nosotros`, `/admin/login`, `/admin/orders`, `/admin/orders/[orderId]`, `/admin/menu`, `/admin/settings`, and not-found state — tests FIRST
- [X] T023 Implement app shell, providers, and route placeholders: `src/app/providers.tsx` (TanStack QueryClient defaults, live-region/toast provider), update `src/app/layout.tsx`, `src/app/not-found.tsx`, and placeholder files for all routes and module page components: `src/app/page.tsx` (→ `src/modules/catalog/components/MenuPage.tsx` placeholder), `src/app/checkout/page.tsx` (→ `src/modules/ordering/components/CheckoutPage.tsx` placeholder), `src/app/order/[trackingToken]/page.tsx` (→ `src/modules/tracking/components/TrackingPage.tsx` placeholder), `src/app/nosotros/page.tsx` (→ `src/modules/about/components/AboutPage.tsx` placeholder), `src/app/admin/login/page.tsx` (→ `src/modules/admin-auth/components/AdminLoginPage.tsx` placeholder), `src/app/admin/(protected)/layout.tsx` + `orders/page.tsx` + `orders/[orderId]/page.tsx` + `menu/page.tsx` + `settings/page.tsx` (placeholders mapping to `OrderBoardPage`, `OrderDetailPage`, `AdminMenuPage`, `AdminSettingsPage` placeholders)

**Checkpoint**: Foundation ready — migration/storage/RLS tested against fake adapter, domain kernel green, admin auth routes and guard working, frontend shell builds with placeholders; user story implementation can begin.

---

## Phase 3: User Story 1 — Browse the menu and learn about Nuna Coffee (Priority: P1) 🎯 MVP

**Goal**: Customers see the live menu/storefront with Potosí address, hours, live open/closed status, WhatsApp contact, delivery availability, search/filter, product configuration with selection rules and live price, sold-out states, and the "Nosotros / Perfil del Creador" page.

**Independent Test**: With seeded data and controlled clock, load menu at open/closed boundary times, verify store header facts, search `cafe`/non-matching, configure Latte with required/max rules and live price, confirm unavailable states, open `/nosotros` and verify creator profile/brand/address; run axe/keyboard checks — no ordering needed.

**Module**: M1 → `specs/001-nuna-coffee-mvp/modules/01-menu-catalog.md` (`FR-M1-01`–`FR-M1-09`)

### Tests for User Story 1 (REQUIRED — write FIRST, ensure they FAIL before implementation) ⚠️

- [X] T024 [P] [US1] Contract tests in `tests/contract/public.contract.test.ts`: `GET /api/menu` matches `MenuResponse`, `GET /api/store/status` matches `PublicStoreStatus` (address const, hours const, `isOpenNow`, `orderingAvailable`, `deliveryEnabled`, `whatsappNumber` pattern, `paymentQrImageUrl` nullable, `creator {name,bio}`), `GET /api/products/{slug}` 200 `PublicProduct` and 404 `PRODUCT_NOT_FOUND`
- [X] T025 [P] [US1] API route tests in `tests/api/menu.test.ts`: public visibility rules (`Product.isActive`, `Category.isActive`, `OptionGroup.isActive`, `Option.isActive`), active-only option exposure, deterministic ordering (`displayOrder`, `createdAt`, `id`), archived category hides products, unavailable items included with `isAvailable: false`, store status computed from fixed hours at controlled clocks (`08:59`, `09:00`, `11:59`, `12:00`, `15:59`, `16:00`, `20:59`, `21:00`, `22:00` `America/La_Paz`), `orderingAvailable = acceptingOrders && isOpenNow`, public payload excludes admin fields/proof URLs
- [X] T026 [P] [US1] Component tests in `tests/components/menu-page.test.tsx`, `product-detail.test.tsx`, `about-page.test.tsx`: store header shows "Nuna Coffee", address "Renato Prada 20, entre Eduardo Pérez y G. Pacheco", hours, live open/closed badge, WhatsApp number, delivery hint; category tabs; accent-insensitive search ("cafe" finds "Café del Día"); search/category empty states; closed banner when ordering unavailable; "Agotado" unavailable product/option disabled; SINGLE default/required, MULTI max selection prevention, live price update, add disabled until valid; `/nosotros` shows brand story, location/hours, and "Perfil del Creador" with creator name/bio

### Implementation for User Story 1

- [X] T027 [US1] Implement catalog service and public catalog routes: `src/modules/catalog/catalog.service.ts` (public menu/store status/product projections using server Supabase client; server `isOpenNow` via `hours.ts`; ordering/visibility per `data-model.md` `Category.isActive`/`Category.displayOrder`, `Product.isActive`/`Product.isAvailable`/`Product.displayOrder`/`Product.imageUrl`, `OptionGroup.isActive`/`OptionGroup.displayOrder`, `Option.isActive`/`Option.isAvailable`/`Option.displayOrder`, `StoreSettings.storeName`/`StoreSettings.address`/`StoreSettings.whatsappNumber`/`StoreSettings.acceptingOrders`/`StoreSettings.deliveryEnabled`/`StoreSettings.paymentQrImageUrl`/`StoreSettings.paymentQrUpdatedAt`/`StoreSettings.creatorName`/`StoreSettings.creatorBio`), `src/app/api/menu/route.ts`, `src/app/api/store/status/route.ts`, `src/app/api/products/[slug]/route.ts`
- [X] T028 [P] [US1] Implement frontend catalog API and hooks: `src/modules/catalog/catalog.api.ts`, `src/modules/catalog/catalog.hooks.ts` (`useMenu`, `useStoreStatus`, `useProduct`; refetch on focus + every 30 s while visible; keep previous data; typed responses)
- [X] T029 [P] [US1] Implement catalog display components: `src/modules/catalog/components/StoreHeader.tsx`, `StoreStatusBanner.tsx` (address, hours, open/closed, WhatsApp, delivery hint, closed banner), `CategoryTabs.tsx`, `SearchBar.tsx`, `ProductCard.tsx` (`Bs` price, "desde" indicator when deltas can raise price, image alt/fallback, "Agotado")
- [X] T030 [US1] Implement product configuration components: `src/modules/catalog/components/OptionGroupSelector.tsx`, `ProductDetailDialog.tsx` (Radix Dialog; SINGLE/MULTI, required/min/max enforcement, unavailable options disabled, default preselection, live unit price, accessible labels/errors; "Agregar al carrito" enabled only when valid and calls `onAddToCart` prop — actual cart wiring in US2)
- [X] T031 [US1] Implement `src/modules/catalog/components/MenuPage.tsx` replacing placeholder and wire `src/app/page.tsx`: integrates StoreHeader/StatusBanner, CategoryTabs, SearchBar, grouped ProductCard list, ProductDetailDialog, combined filter+search, loading skeleton, empty category/search states, error/retry, closed banner
- [X] T032 [P] [US1] Implement About/Nosotros: `src/modules/about/components/AboutPage.tsx` and `CreatorProfileSection.tsx` replacing placeholder, wire `src/app/nosotros/page.tsx`; displays Nuna Coffee brand story, Potosí address, hours, contact/delivery info from store status, and "Perfil del Creador" from `creatorName`/`creatorBio`
- [X] T033 [P] [US1] E2E test `e2e/menu.spec.ts` plus real fixture helpers in `e2e/fixtures.ts` (local Supabase state reset/seed helpers): 360 px flow loads menu/store facts, searches with/without accents, opens Latte, enforces required/max options, checks live price update and unavailable states, visits `/nosotros`, runs axe scan on `/`, product dialog, and `/nosotros` with zero critical/serious violations

**Checkpoint**: US1 fully functional and independently testable — public menu, store facts/hours, product configuration, Nosotros/Creator, accessibility.

---

## Phase 4: User Story 2 — Place a pickup or delivery order with cash or QR payment (Priority: P1) 🎯 MVP

**Goal**: Customers build a persistent guest cart, complete checkout (full name, WhatsApp phone, pickup time or delivery reference when enabled, notes, cash on pickup or QR with QR image + exact total + "Ya pagué - Enviar comprobante" proof upload), receive server-priced order with order number, tracking link, WhatsApp button prefilled to store number; Make webhook fires server-side without ever failing orders.

**Independent Test**: With seeded data, add configured items, reload for persistence; place pickup cash order; place QR order with proof; verify server totals/snapshots/order number/token, proof stored privately, webhook called/skipped/failed-but-201, confirmation fields, WhatsApp URL, cart cleared. Then exercise delivery OFF, closed hours/acceptingOrders, QR not configured, proof missing/invalid/unexpected, sold-out, price changed, invalid selection/limits — each must create no order and preserve cart.

**Module**: M2 → `specs/001-nuna-coffee-mvp/modules/02-cart-ordering.md` (`FR-M2-01`–`FR-M2-14`)

### Tests for User Story 2 (REQUIRED — write FIRST, ensure they FAIL before implementation) ⚠️

- [X] T034 [P] [US2] Backend unit tests `tests/unit/pricing.test.ts` (unit = base + deltas; line = unit × quantity; subtotal = total = Σ lines; integer centavos BOB), `tests/unit/order-number.test.ts` (business date rollover in `America/La_Paz`, `N-YYYYMMDD-NNN` zero-padding and 4+ digit growth), `tests/unit/whatsapp.test.ts` (es-BO template for pickup/delivery + cash/QR, phone digits, `encodeURIComponent` safety, `wa.me` URL format)
- [X] T035 [P] [US2] Contract tests in `tests/contract/orders.contract.test.ts` for `POST /api/orders` multipart: 201 `OrderCreatedResponse` (orderNumber, 32-char trackingToken, trackingUrl, whatsappUrl pattern, snapshot items/options, totals, paymentStatus/status, statusEvents), request payload validation against `OrderCreatePayload`, and error envelopes for `STORE_CLOSED`, `DELIVERY_UNAVAILABLE`, `QR_NOT_CONFIGURED`, `ITEM_UNAVAILABLE`, `OPTION_UNAVAILABLE`, `INVALID_SELECTION`, `CART_LIMIT_EXCEEDED`, `PRICE_CHANGED` (409), `PROOF_REQUIRED`/`PROOF_INVALID`/`PROOF_UNEXPECTED`/`VALIDATION_ERROR` (422), `UPLOAD_FAILED` (500)
- [X] T036 [P] [US2] API route tests in `tests/api/orders-create.test.ts`: cash pickup success (status RECEIVED/payment UNPAID, snapshots, initial event `null→RECEIVED`, counter increment); QR success (proof uploaded to `orders/{orderId}/{uuid}.{ext}`, payment PAYMENT_SUBMITTED, metadata fields); phone normalization; pickupTime required iff PICKUP and deliveryReference iff DELIVERY; `acceptingOrders=false` OR outside hours → `409 STORE_CLOSED`; delivery OFF → `409 DELIVERY_UNAVAILABLE`; QR without QR configured → `409 QR_NOT_CONFIGURED`; missing proof → `422 PROOF_REQUIRED`; invalid MIME/zero-byte/>5 MiB → `422 PROOF_INVALID`; proof on cash → `422 PROOF_UNEXPECTED`; storage failure → `500 UPLOAD_FAILED` + no order; DB failure after upload deletes proof + rolls back; tampered expected prices/total → `409 PRICE_CHANGED` with current totals; server-authoritative totals ignoring client money; unavailable product/option, invalid selection rules, quantity/line limits; 50 concurrent submissions yield 50 unique gap-free numbers and distinct tokens; `whatsappUrl` built from `StoreSettings.whatsappNumber`
- [X] T037 [P] [US2] API tests `tests/api/webhook.test.ts` for `src/lib/api/webhook.ts`: `MAKE_WEBHOOK_URL` empty → skipped, no fetch called; success → exactly one JSON POST with `order.created` payload fields per `contracts/integrations.md` §5 (including `trackingUrl`, `whatsappUrl`, `hasPaymentProof`, signed proof URL TTL ≤ 24 h when QR); non-2xx/network error/timeout → abort within 3 s, logged failure category without URL/secrets/signed URL/full phone, function never throws; order handler still returns `201` and persists all webhook outcomes
- [X] T038 [P] [US2] Frontend unit tests `tests/unit/cart-logic.test.ts` (line identity product + sorted optionIds + normalized note; identical merge up to 20; separate option lines; 20-line cap; quantity bounds; unit/line/total computation), `tests/unit/cart-store.test.ts` (Zustand persisted `nuna.cart.v1` hydration, stale/unavailable flagging, clear on success only)
- [X] T039 [P] [US2] Component tests `tests/components/checkout-form.test.tsx`, `order-confirmation.test.tsx`: cart lines/totals `Bs`, quantity stepper limits, remove/clear, empty cart; checkout validation (customerName 2–60, phone, pickupTime 1–40 for PICKUP, deliveryReference 1–200 for DELIVERY, notes ≤300, item notes ≤200); delivery option hidden/disabled when `deliveryEnabled=false`; payment method cash vs QR; QR panel shows QR image, exact total "Total a pagar: Bs X.XX", "Ya pagué - Enviar comprobante" file input with type/size pre-check and preview; submit disabled while pending; server errors mapped preserving cart/form; confirmation shows order number, status, payment status, items/totals, pickup time/delivery reference, tracking link, and WhatsApp button using `whatsappUrl` with correct label/fallback; clipboard fallback

### Implementation for User Story 2

- [X] T040 [US2] Implement ordering domain helpers and webhook sender: `src/lib/domain/pricing.ts`, `src/lib/domain/order-number.ts`, `src/lib/domain/whatsapp.ts` (prefilled es-BO message + `wa.me` URL builder), `src/lib/api/webhook.ts` (server-only Make webhook POST with `AbortController` 3 s timeout, empty skip, safe structured logging, never throws; signed proof URL TTL ≤ 24 h constructed by service)
- [X] T041 [US2] Implement ordering schemas/repository/service: `src/modules/ordering/ordering.schemas.ts` (Zod `OrderCreatePayload` with `Order.customerName` 2–60, `Order.customerPhone` pattern, `Order.pickupTime` 1–40, `Order.deliveryReference` 1–200, `Order.notes` ≤300, item notes ≤200, `Order.paymentMethod`, items 1–20/qty 1–20/optionIds unique; proof file validation helpers for MIME `image/jpeg|image/png|image/webp`, size 1–5,242,880 bytes), `src/modules/ordering/orders.repository.ts` (Supabase calls incl. `create_order` RPC), `src/modules/ordering/orders.service.ts` (store gating via `StoreSettings.acceptingOrders` + `isOpenNow`; delivery gating via `StoreSettings.deliveryEnabled`; QR gating via `StoreSettings.paymentQrImagePath`; proof upload/cleanup via storage helper; availability/selection/pricing per `Product.isAvailable`, `Option.isAvailable`, `OptionGroup.minSelections`/`maxSelections`, `Option.priceDeltaCents`, `Product.basePriceCents`; token/order id generation; snapshots `OrderItem.productName`/`unitPriceCents`/`quantity`/`lineTotalCents`/`notes` + `OrderItemOption.optionName`/`priceDeltaCents`; `Order.paymentProofPath`/`paymentProofMimeType`/`paymentProofSizeBytes`/`paymentProofUploadedAt`; totals/currency `Order.subtotalCents`/`Order.totalCents`/`Order.currency`; `Order.paymentStatus` cash `UNPAID` vs QR `PAYMENT_SUBMITTED`; initial `OrderStatusEvent`; `whatsappUrl` via `whatsapp.ts`; calls webhook best-effort after commit; injectable dependencies for tests)
- [X] T042 [US2] Implement order creation Route Handler `src/app/api/orders/route.ts`: `POST` multipart parsing (`payload` JSON + optional `paymentProof` binary), rate limit 10/min/IP, delegate to `orders.service.ts`, call `sendMakeWebhook` after commit (capture outcome log, never fail order), return `201 OrderCreatedResponse` or error envelope; add route to app
- [X] T043 [P] [US2] Implement frontend cart state: `src/modules/cart/cart.logic.ts` and `cart.store.ts` (Zustand persist middleware with versioned localStorage key `nuna.cart.v1`, line identity/merge, quantity 1–20, max 20 lines, item note, totals derived from menu prices, clear-on-success, stale item flag)
- [X] T044 [P] [US2] Implement frontend cart components: `src/modules/cart/components/CartDrawer.tsx`, `CartLineItem.tsx`, `CartSummary.tsx`, `QuantityStepper.tsx` (accessible stepper labels, remove, empty state, stale-item resolution link, `Bs` totals)
- [X] T045 [P] [US2] Implement frontend ordering API/hooks: `src/modules/ordering/ordering.api.ts` (build `FormData` with `payload` JSON including expected prices/total + optional `paymentProof`; POST `/api/orders`), `ordering.hooks.ts` (`useCreateOrder`: pending state, error code → es-BO message mapping, clear cart only on 201, expose confirmation data)
- [X] T046 [US2] Wire cart and add-to-cart into storefront: update `src/modules/catalog/components/ProductDetailDialog.tsx` and `MenuPage.tsx` to use cart store (add configured item, accessible live feedback), add cart badge/drawer trigger in `StoreHeader.tsx`/layout, wire `src/modules/cart/components/CartDrawer.tsx`
- [X] T047 [US2] Implement checkout and confirmation UI: `src/modules/ordering/components/CheckoutPage.tsx` (replace placeholder; cart review + form), `CheckoutForm.tsx` (React Hook Form + Zod, all fields per FR-M2-04, delivery option only when enabled, payment method selector, pending disable, error mapping, refresh menu on `PRICE_CHANGED`), `PaymentMethodSelector.tsx`, `QrPaymentPanel.tsx` (QR image from store status, "Total a pagar: Bs X.XX", "Ya pagué - Enviar comprobante" upload, client pre-check/preview), `ProofUpload.tsx`, `OrderConfirmation.tsx` (order number, status, items/options, totals, fulfillment info, payment method/status, tracking link `/order/{trackingToken}`, copyable link fallback), `WhatsAppButton.tsx` (uses `whatsappUrl`, labels "Enviar comprobante por WhatsApp" for QR / "Escribir por WhatsApp" for cash); wire `src/app/checkout/page.tsx`
- [X] T048 [P] [US2] E2E test `e2e/customer-order.spec.ts`: pickup cash order (cart persist across reload, confirmation, cart cleared, WhatsApp button href); delivery order when enabled; QR order with proof upload (QR image visible, exact total, "Ya pagué - Enviar comprobante", confirmation status "Comprobante enviado", proof stored/not public); delivery OFF/closed/QR absent/proof-invalid rejection paths preserve cart; Make webhook stub receives payload / empty env skips without failing order; 360 px viewport

**Checkpoint**: US1 + US2 form the MVP revenue loop — browse, configure, cart, checkout (cash/QR, pickup/delivery gating), proof upload, webhook, WhatsApp, confirmation.

---

## Phase 5: User Story 3 — Track order status (Priority: P2)

**Goal**: Customers follow their order and payment verification on a private link with statuses, timeline, pickup time/delivery reference, payment labels, automatic refresh, and resilient error handling.

**Independent Test**: Create cash and QR orders, open `/order/{trackingToken}`, verify summary/labels/timezone/privacy; simulate admin status/payment changes (fixture helper in this story's E2E) and confirm updates within 10 s and polling stop on terminal; invalid tokens → generic 404; network failure retains last state with retry.

**Module**: M3 → `specs/001-nuna-coffee-mvp/modules/03-order-tracking.md` (`FR-M3-01`–`FR-M3-07`)

### Tests for User Story 3 (REQUIRED — write FIRST, ensure they FAIL before implementation) ⚠️

- [X] T049 [P] [US3] Contract tests added to `tests/contract/orders.contract.test.ts`: `GET /api/orders/{trackingToken}` 200 `OrderPublic` for valid token, `404 ORDER_NOT_FOUND` for unknown/malformed token; verify `OrderPublic` excludes customer name/phone, proof fields/URL, admin actor fields, webhook data
- [X] T050 [P] [US3] API route tests `tests/api/orders-tracking.test.ts`: public projection privacy (no `customerName`, `customerPhone`, `paymentProofPath`, `paymentProofUrl`, `changedByAuthUserId`/`changedByEmail`, webhook/signed URL), ordered `OrderStatusEventPublic` (fromStatus/toStatus/reason/createdAt), cash and QR payment status values, cancellation reason, pickupTime/deliveryReference, unknown/malformed token → `404`, rate limit 60/min
- [X] T051 [P] [US3] Component tests `tests/components/tracking-page.test.tsx`: es-BO labels for statuses including `PAYMENT_SUBMITTED`→"Comprobante enviado" and cash "Pendiente de pago"; timeline timestamps in `America/La_Paz` regardless of device timezone; polling ≤10 s (target 5 s) while active, stops on COMPLETED/CANCELLED; refetch on focus; manual refresh; error retains last state with notice/retry; generic "Pedido no encontrado" 404 state; copy-link clipboard fallback; ARIA live status announcements

### Implementation for User Story 3

- [X] T052 [US3] Implement public tracking backend: add `getOrderByTrackingToken` to `src/modules/ordering/orders.service.ts`/`orders.repository.ts` (returns `OrderPublic` fields from `Order.id`, `Order.orderNumber`, `Order.status`, `Order.paymentMethod`, `Order.paymentStatus`, `Order.fulfillmentType`, `Order.pickupTime`, `Order.deliveryReference`, `Order.notes`, `Order.currency`, `Order.subtotalCents`, `Order.totalCents`, `Order.createdAt`, `Order.updatedAt`, `Order.statusUpdatedAt`, snapshot items/options, ordered public `OrderStatusEvent` fields; excludes name/phone/proof/actor) and create `src/app/api/orders/[trackingToken]/route.ts` (no-store, rate limit 60/min/IP, malformed/unknown → `404 ORDER_NOT_FOUND`)
- [X] T053 [P] [US3] Implement frontend tracking API and hooks: `src/modules/tracking/tracking.api.ts`, `tracking.hooks.ts` (`useOrderTracking`: poll every 5 s while status ∈ RECEIVED/PREPARING/READY, stop on COMPLETED/CANCELLED, refetch on focus/visibility, retain previous data on error, expose manual refetch/error/not-found)
- [X] T054 [P] [US3] Implement tracking UI: `src/modules/tracking/components/TrackingPage.tsx` (replace placeholder), `StatusTimeline.tsx` (chronological events, current highlight, cancellation reason, `America/La_Paz` timestamps), `OrderSummaryCard.tsx` (order number, status/payment badges es-BO, pickup time or delivery reference, items/options/item notes, subtotal/total `Bs`, copy-link fallback, ARIA live); wire `src/app/order/[trackingToken]/page.tsx`
- [X] T055 [P] [US3] E2E test `e2e/tracking.spec.ts`: place order, open tracking at 360 px, verify labels/timeline/fulfillment/payment status, update order status/payment via fixture helper in `e2e/fixtures.ts` (documented US3-independent stand-in for admin actions) and assert UI updates within 10 s, cancel with reason terminal state, invalid token generic not-found, offline/retry state retains data, axe scan zero critical/serious

**Checkpoint**: US3 independently testable — private tracking with payment states, live updates, privacy, resilient errors.

---

## Phase 6: User Story 4 — Admin manage incoming orders and verify QR payments (Priority: P2)

**Goal**: Admin signs in via Supabase Auth (Admin only), sees live oldest-first order board with pickup/delivery details and proof viewer, advances orders through the state machine, cancels with reason, verifies payments, and reviews audit history.

**Independent Test**: Sign in as local seeded Supabase Auth admin; place cash/QR orders; verify board within 10 s; open QR proof via signed URL (TTL ≤600 s); advance through all statuses, verify audit actor/timestamps; invalid transitions 409; cancel with reason; payment toggles; unauthenticated 401/redirect.

**Module**: M4 → `specs/001-nuna-coffee-mvp/modules/04-staff-order-board.md` (`FR-M4-01`–`FR-M4-11`)

### Tests for User Story 4 (REQUIRED — write FIRST, ensure they FAIL before implementation) ⚠️

- [X] T056 [P] [US4] Backend unit tests `tests/unit/state-machine.test.ts`: allowed transitions (`RECEIVED → PREPARING`, `PREPARING → READY`, `READY → COMPLETED`, `{RECEIVED, PREPARING, READY} → CANCELLED`), all disallowed/duplicate/skip/terminal transitions rejected, cancellation reason required trimmed 1–200 and forbidden on non-cancel transitions, payment transition guards (cancelled rejected)
- [X] T057 [P] [US4] Contract tests added to `tests/contract/admin.contract.test.ts`: auth responses (`AdminMe`), `GET /api/admin/orders` active/history + filters/pagination, `GET /api/admin/orders/{orderId}` `AdminOrderDetail` including `paymentProofUrl` nullable, `PATCH .../status` 200 + 409 `INVALID_TRANSITION` + 422, `PATCH .../payment` 200 + 409 `ORDER_CANCELLED`, plus `401`/`403`/`404` responses
- [X] T058 [P] [US4] API route tests `tests/api/admin-orders.test.ts`: `requireAdmin` rejects unauthenticated `401`/non-allowlisted `403`; active queue oldest-first (`Order.createdAt`, `Order.orderNumber`) + status filter/counts; history for today's business date `America/La_Paz` newest-first + limit/offset; card fields incl customerName/Phone, pickupTime/deliveryReference, items/options, paymentMethod/paymentStatus, `hasPaymentProof`; detail returns `paymentProofUrl` signed URL TTL ≤600 s only when proof exists, null otherwise; transitions persist atomic `OrderStatusEvent` (`fromStatus`, `toStatus`, `reason`, `changedByAuthUserId`, `changedByEmail`, `createdAt`) updating `Order.status`/`statusUpdatedAt`/`updatedAt`; cancel without/with reason; invalid transitions; concurrent conflicting transitions one success/one 409 with `details.currentStatus`; payment toggle rules/idempotent/cancelled 409; unknown order 404
- [X] T059 [P] [US4] Component tests `tests/components/admin-login.test.tsx`, `order-board.test.tsx`: login validation/generic error/redirect preserving next path; protected redirect; board card fields and new-order highlight until action; filter tabs with counts; polling ≤5 s preserving scroll/filter/open dialog; actions per status; cancel dialog requires trimmed reason; 409 conflict shows notice and refreshes; payment toggle labels; detail page timeline with admin email/"Sistema" and `America/La_Paz` timestamps; proof viewer opens signed URL; session-expiry redirect

### Implementation for User Story 4

- [X] T060 [US4] Implement state machine, admin-orders schemas/service: `src/lib/domain/state-machine.ts` (transition table, cancel/payment guards, initial event helper), `src/modules/admin-orders/admin-orders.schemas.ts` (list query, status update, payment update Zod schemas; `Order.status`/`Order.paymentStatus` enum validation), `src/modules/admin-orders/admin-orders.service.ts` (active/history queries with filters/pagination using business-date helper; detail projection with signed proof URL via storage helper TTL 600; atomic conditional status update + audit insert using `OrderStatusEvent.changedByAuthUserId`/`changedByEmail`; payment update rules; structured logs)
- [X] T061 [US4] Implement admin orders Route Handlers: `src/app/api/admin/orders/route.ts` (GET list), `src/app/api/admin/orders/[orderId]/route.ts` (GET detail), `src/app/api/admin/orders/[orderId]/status/route.ts` (PATCH), `src/app/api/admin/orders/[orderId]/payment/route.ts` (PATCH), each using `requireAdmin` and admin-orders service/schemas
- [X] T062 [P] [US4] Implement frontend admin auth: `src/modules/admin-auth/auth.api.ts`, `auth.hooks.ts` (`useAdminMe`, `useAdminLogin`, `useAdminLogout`), `components/AdminLoginPage.tsx` (replace placeholder; es-BO accessible form, generic credential error, redirect to `next` or `/admin/orders`), wire `src/app/admin/login/page.tsx`
- [X] T063 [P] [US4] Implement frontend admin-orders API/hooks: `src/modules/admin-orders/admin-orders.api.ts`, `admin-orders.hooks.ts` (active/history queries polling every 5 s while visible, refetch on focus/visibility, keep previous data, error state; status/payment mutations with conflict handling + invalidation; detail query)
- [X] T064 [P] [US4] Implement admin board components: `src/modules/admin-orders/components/OrderBoardPage.tsx` (replace placeholder; status tabs Todos/Recibidos/En preparación/Listos with counts + today's history with load more, connection notice, preserved state on poll), `OrderCard.tsx` (order number, elapsed time via `useNow`, customer name/WhatsApp phone, pickup time or delivery reference, order notes, items/options/item notes, status/payment badges, proof action), `StatusActions.tsx` (allowed actions: "Iniciar preparación", "Marcar listo", "Completar", "Cancelar pedido"), `CancelOrderDialog.tsx` (Radix dialog, trimmed reason 1–200), `PaymentToggle.tsx` ("Marcar como pagado"/"Marcar como no pagado"), `ProofViewer.tsx` ("Ver comprobante" opens signed URL)
- [X] T065 [US4] Implement admin order detail page `src/modules/admin-orders/components/OrderDetailPage.tsx` replacing placeholder and wire `src/app/admin/(protected)/orders/[orderId]/page.tsx`: full fields, proof preview link if present, status-event history with actor email or "Sistema" and `America/La_Paz` timestamps, allowed actions for current status, link back to board
- [X] T066 [US4] Implement admin protected layout, shell, and navigation: `src/app/admin/(protected)/layout.tsx` (server-side Supabase Auth guard redirecting unauthenticated to `/admin/login?next=<path>`, renders `AdminLayout`), `src/modules/admin-shell/components/AdminLayout.tsx`, `AdminNav.tsx` (links Órdenes/Menú/Configuración, logout using admin-auth hook, current admin email; responsive ≥360 px; reserves slot for `DeliveryReminderBanner`), update `src/app/admin/(protected)/orders/page.tsx` wiring
- [X] T067 [P] [US4] E2E test `e2e/admin-orders.spec.ts`: unauthenticated `/admin/orders` redirect; local admin sign-in/logout; new cash/QR orders appear on board within 10 s; QR proof viewer loads private proof via signed URL; advance to COMPLETED appears in today's history with audit; cancel with reason reflected on tracking; mark paid/unpaid; direct invalid transition API 409; two browser contexts conflict → refresh notice; axe scan on login/board

**Checkpoint**: US4 independently testable — admin can operate orders and verify QR payments with enforced state machine and audit trail.

---

## Phase 7: User Story 5 — Admin manage menu, store settings, delivery toggle, and QR image (Priority: P3)

**Goal**: Admin fully manages menu/availability, store name, WhatsApp reception number, accepting-orders toggle, delivery toggle with reminder banner (outside hours or >4 h), single payment QR image upload/replace, and creator profile; customer surfaces reflect changes immediately.

**Independent Test**: As admin, CRUD/archive menu entities and verify public menu/pricing/snapshots/validation; update WhatsApp number and verify customer links; toggle delivery and verify checkout options + reminder warnings/banner across open/closed/>4h states; upload/replace QR and verify QR checkout; update creator profile and verify `/nosotros`; exercise invalid uploads/Storage failure/role guards.

**Module**: M5 → `specs/001-nuna-coffee-mvp/modules/05-store-admin.md` (`FR-M5-01`–`FR-M5-12`)

### Tests for User Story 5 (REQUIRED — write FIRST, ensure they FAIL before implementation) ⚠️

- [X] T068 [P] [US5] Backend unit tests `tests/unit/delivery-warnings.test.ts` (delivery OFF → `[]`; ON+closed → `OUTSIDE_BUSINESS_HOURS`; ON+open+enabled >4h → `ENABLED_OVER_4_HOURS`; exactly 4h → no over-4h warning; both codes simultaneously; boundary times `09:00`/`12:00`/`16:00`/`21:00`; `deliveryEnabledAt` update rules for OFF→ON, idempotent ON keeps timestamp, OFF clears) and frontend unit `tests/unit/price-input.test.ts` ("28.5"/"28,50" → 2850 centavos; invalid/>2 decimals rejected; format back)
- [X] T069 [P] [US5] Contract tests added to `tests/contract/admin.contract.test.ts`: `GET /api/admin/menu` `AdminMenuResponse` (incl. archived), category/product/option-group/option POST/PATCH/DELETE, product/option availability PATCH, `GET/PATCH /api/admin/settings` `StoreSettingsAdmin` (incl. `deliveryEnabledAt`, `deliveryWarnings`, `isOpenNow`, `orderingAvailable`, QR URL/updatedAt, creator fields, read-only address), `POST /api/admin/payment-qr` `PaymentQrResponse` multipart, `401`/`403`/`404`/`409 SLUG_CONFLICT`/`422`/`500 UPLOAD_FAILED`
- [X] T070 [P] [US5] API route tests `tests/api/admin-menu.test.ts`: category/product/group/option CRUD against every `data-model.md` constraint (`Category.name` 1–60, `Category.slug` kebab/unique 1–60, `Category.displayOrder` ≥0, `Category.isActive`; `Product.name` 1–80, `Product.slug` kebab/global unique 1–80, `Product.description` ≤300, `Product.basePriceCents` 100–1,000,000, `Product.imageUrl` http(s) ≤500, `Product.categoryId` exists, `Product.displayOrder`, `Product.isAvailable`, `Product.isActive`; `OptionGroup.name` 1–60, `OptionGroup.selectionType`, `OptionGroup.isRequired` ⇔ `minSelections` ≥1, `OptionGroup.minSelections` 0–10, `OptionGroup.maxSelections` 1–10 and SINGLE/MULTI invariants, `OptionGroup.displayOrder`, `OptionGroup.isActive`; `Option.name` 1–60, `Option.priceDeltaCents` 0–100,000, `Option.isDefault` SINGLE-only and max one per group, `Option.isAvailable`, `Option.isActive`, `Option.displayOrder`); nested product+groups+options atomic rollback; slug conflict `409`; unknown id `404`; archive semantics hiding category/products publicly while preserving order snapshots; availability toggles effective for public menu/order validation; deterministic admin ordering tie-breaks; unauthenticated `401`/allowlist `403`
- [X] T071 [P] [US5] API route tests `tests/api/admin-settings.test.ts`: `StoreSettings.storeName` 1–60, `StoreSettings.whatsappNumber` normalization `+591` + 7–8 digits (spaces/hyphens/prefix accepted, invalid `422`), `StoreSettings.acceptingOrders` toggle blocks/allows orders, `StoreSettings.deliveryEnabled` toggle sets/keeps/clears `StoreSettings.deliveryEnabledAt`, `deliveryWarnings`/`isOpenNow` computed with fixed clocks (outside hours, >4h strict, both, none), `StoreSettings.creatorName` 1–80 / `creatorBio` 1–600, read-only address, `StoreSettings.updatedAt`/`updatedByAuthUserId` set; public store status reflects updates; auth guards
- [X] T072 [P] [US5] API route tests `tests/api/payment-qr.test.ts`: valid JPEG/PNG/WebP upload/replace stores object `payment-qr` bucket path and updates `paymentQrImagePath`/`paymentQrImageUrl`/`paymentQrUpdatedAt`/`updatedAt`/`updatedByAuthUserId`; public status returns URL with cache-buster `?v=<epochMs>`; invalid MIME/empty/>5 MiB → `422 PROOF_INVALID`; Storage error → `500 UPLOAD_FAILED` leaving previous image/settings intact; auth 401/403
- [X] T073 [P] [US5] Component tests `tests/components/admin-menu.test.tsx`, `admin-settings.test.tsx`: admin menu list incl archived badges, create/edit/archive forms with accessible field errors, SINGLE/MULTI/default validation feedback, availability toggles, archive confirmations, deterministic ties; settings form storeName/whatsapp/acceptingOrders/creator validation; delivery toggle with banner rendered for `OUTSIDE_BUSINESS_HOURS`, `ENABLED_OVER_4_HOURS`, both, none; QR upload preview/replace/error messages; read-only address/hours display

### Implementation for User Story 5

- [X] T074 [US5] Implement delivery warnings domain and admin-menu schemas/service: `src/lib/domain/delivery-warnings.ts` (compute `OUTSIDE_BUSINESS_HOURS`/`ENABLED_OVER_4_HOURS`, `deliveryEnabledAt` transition rules), `src/modules/admin-menu/admin-menu.schemas.ts` (Zod create/update/availability schemas + cross-field selection rules `INVALID_SELECTION_RULES`, default option rules `INVALID_DEFAULT_OPTION`/`DEFAULT_OPTION_CONFLICT`, image URL `INVALID_IMAGE_URL`), `src/modules/admin-menu/admin-menu.service.ts` (admin menu query incl archived ordered deterministically; category/product/group/option create/update/archive soft-delete; nested product + groups + options atomic creation; slug conflict mapping; availability toggles; structured logs)
- [X] T075 [US5] Implement admin menu Route Handlers using `requireAdmin`: `src/app/api/admin/menu/route.ts`, `src/app/api/admin/menu/categories/route.ts`, `src/app/api/admin/menu/categories/[categoryId]/route.ts`, `src/app/api/admin/menu/products/route.ts`, `src/app/api/admin/menu/products/[productId]/route.ts`, `src/app/api/admin/menu/products/[productId]/availability/route.ts`, `src/app/api/admin/menu/products/[productId]/option-groups/route.ts`, `src/app/api/admin/menu/option-groups/[groupId]/route.ts`, `src/app/api/admin/menu/option-groups/[groupId]/options/route.ts`, `src/app/api/admin/menu/options/[optionId]/route.ts`, `src/app/api/admin/menu/options/[optionId]/availability/route.ts`
- [X] T076 [US5] Implement admin settings service/schemas and QR upload logic: `src/modules/admin-settings/admin-settings.schemas.ts` (settings update Zod incl. `StoreSettings.storeName`, `StoreSettings.whatsappNumber` input normalization to `^\+591\d{7,8}$`, `StoreSettings.acceptingOrders`, `StoreSettings.deliveryEnabled`, `StoreSettings.creatorName`, `StoreSettings.creatorBio`; `StoreSettingsUpdate` min 1 property), `src/modules/admin-settings/admin-settings.service.ts` (read/update settings with `StoreSettings.updatedAt`/`updatedByAuthUserId`; deliveryEnabledAt rules; compute `deliveryWarnings`, `isOpenNow`, `orderingAvailable`; payment QR upload/replace via storage helper validating MIME/empty/≤5,242,880 bytes and updating `paymentQrImagePath`/`paymentQrImageUrl`/`paymentQrUpdatedAt`; returns `StoreSettingsAdmin`/`PaymentQrResponse`)
- [X] T077 [US5] Implement admin settings and QR upload Route Handlers: `src/app/api/admin/settings/route.ts` (GET/PATCH), `src/app/api/admin/payment-qr/route.ts` (POST multipart field `file`), both `requireAdmin`, returning proper error envelopes
- [X] T078 [P] [US5] Implement frontend admin-menu API/hooks and price helper: `src/modules/admin-menu/admin-menu.api.ts`, `admin-menu.hooks.ts` (menu query, category/product/option-group/option mutations, availability mutation with invalidation), `priceInput.ts` (Bs decimal ↔ centavos conversion/validation)
- [X] T079 [P] [US5] Implement admin-menu form/toggle components: `src/modules/admin-menu/components/AvailabilityToggle.tsx`, `CategoryForm.tsx`, `ProductForm.tsx` (nested option groups/options editing), `OptionGroupForm.tsx` (selection type/required/min/max validation feedback), `OptionForm.tsx` (delta/default/availability), accessible field error mapping, archive confirmation dialogs
- [X] T080 [US5] Implement admin menu page `src/modules/admin-menu/components/AdminMenuPage.tsx` replacing placeholder and wire `src/app/admin/(protected)/menu/page.tsx`: categories incl archived with nested products/groups/options, display orders, availability toggles, create/edit/reorder/archive flows, loading/empty/error states, deterministic ties
- [X] T081 [P] [US5] Implement frontend admin-settings API/hooks and components: `src/modules/admin-settings/admin-settings.api.ts`, `admin-settings.hooks.ts` (settings query + polling ≤60 s / focus, update mutation, QR upload mutation), `components/DeliveryToggle.tsx`, `PaymentQrUpload.tsx` (file input with preview/validation/replace/error display), `StoreSettingsForm.tsx` (storeName, whatsappNumber, acceptingOrders, read-only address/hours), `CreatorProfileForm.tsx` (creatorName/creatorBio)
- [X] T082 [US5] Implement admin settings page `src/modules/admin-settings/components/AdminSettingsPage.tsx` replacing placeholder and wire `src/app/admin/(protected)/settings/page.tsx`: integrates delivery toggle + warnings, QR upload/replace, store settings, creator profile, accessible success/error feedback
- [X] T083 [US5] Implement global delivery reminder banner: `src/modules/admin-shell/components/DeliveryReminderBanner.tsx` (renders es-BO banner for `OUTSIDE_BUSINESS_HOURS` and/or `ENABLED_OVER_4_HOURS`, link to `/admin/settings`, uses admin settings hook polling ≤60 s and on navigation/focus) and integrate into `src/modules/admin-shell/components/AdminLayout.tsx` so it appears on every protected admin page
- [X] T084 [P] [US5] E2E test `e2e/admin-settings.spec.ts`: admin updates WhatsApp number → public status/order `whatsappUrl` use new number; delivery toggle ON enables checkout delivery and records `deliveryEnabledAt`, OFF disables and blocks delivery order; reminder banner shown for outside-hours and >4h fixtures via controlled DB timestamp/clock helper, hidden when OFF/open/<4h; QR upload + replace reflected in public status and QR checkout, invalid/empty/>5MB rejected, Storage failure simulated leaves previous image; acceptingOrders OFF blocks orders; creator update reflected on `/nosotros`
- [X] T085 [P] [US5] E2E test `e2e/admin-menu.spec.ts`: admin creates category + customizable product with required `SINGLE` group/options → public menu/price/order price correct; edits price → public updated, stale cart gets `409 PRICE_CHANGED`, old order snapshot preserved; availability toggle → "Agotado" + checkout rejection; archive product/category hidden publicly/history intact/reactivate restores; invalid payloads show field errors and persist nothing; deterministic tie ordering

**Checkpoint**: All user stories independently functional — full Next.js + Supabase MVP operational and self-service manageable.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Cross-story verification, hardening, documentation, and gates

- [X] T086 [P] Full accessibility audit and fixes; create `e2e/accessibility.spec.ts` running axe-core at 360 px and desktop on `/`, product dialog, `/checkout` (cash + QR panel), `/order/[trackingToken]`, `/nosotros`, `/admin/login`, `/admin/orders`, `/admin/orders/[orderId]`, `/admin/menu`, `/admin/settings`, plus keyboard-only completion of menu → checkout → tracking and admin cancel-dialog focus trap; fix violations in `src/components/ui/*` and module components
- [X] T087 [P] Responsive QA sweep at 360/768/1280 px across customer and admin screens; fix overflow/target-size/layout issues in `src/app/globals.css` and module components
- [X] T088 [P] Security hardening review and regression checks: verify RLS enabled/no anon policies in `supabase/migrations/0001_init.sql`; verify `SUPABASE_SERVICE_ROLE_KEY`, `MAKE_WEBHOOK_URL`, `ADMIN_EMAILS` never referenced in client components or `NEXT_PUBLIC_*`; verify security headers in `next.config.ts`; upload MIME/size checks, signed URL TTLs, rate limits, public responses exclude PII/proof URLs/admin actors; `.env*` ignored; document Vercel/Supabase production setup in `README.md`; run dependency audit
- [X] T089 [P] Observability verification: write `tests/api/observability.test.ts` asserting structured logs and redaction for order creation, webhook skip/success/failure, proof/QR uploads, status/payment changes, admin auth events, menu/settings mutations (never log passwords, Supabase tokens, service-role key, `MAKE_WEBHOOK_URL`, signed proof URLs, full customer phone); fix logging gaps in `src/lib/api/*` and module services
- [X] T090 [P] Performance smoke checks: create `e2e/performance.spec.ts` validating menu load budget on throttled mobile viewport and API latency smoke checks (generous CI thresholds) per plan goals; verify `npm run build` output and bundle sanity; optimize obvious bottlenecks if exceeded
- [X] T091 [P] Error/edge-state audit across UI modules: loading skeletons, empty states, closed/outside-hours banner, delivery OFF checkout, QR absent disabled state, proof invalid errors, offline/retry polling notices, generic tracking 404, 409 conflict refresh, session-expiry redirect, clipboard fallback; fix gaps
- [X] T092 [P] Documentation: create root `README.md` (overview, Next.js + Supabase + Vercel architecture, module map, prerequisites, env vars, local Supabase setup, `scripts/seed.ts`, Vercel deploy, admin provisioning/sign-ups disabled, links to quickstart/contracts) and reconcile `quickstart.md` commands/values with implementation
- [X] T093 [P] Seed and manual validation: run `supabase db reset && npm run db:seed && npm run db:seed` (idempotent), execute manual quickstart scenarios V1–V6 end-to-end (including Make webhook stub empty/failing and signed proof viewer), record/fix any gaps in owning module files
- [X] T094 Run full quality gate suite (`npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, `npm run build`) and fix all failures; ensure contract validator validates every implemented operation and task checkboxes are updated
- [X] T095 Constitution compliance review: verify all six principles (module boundaries/server-only isolation, tests-first, server-authoritative rules incl. hours/delivery/QR/proof/webhook non-blocking, security/privacy RLS/auth/storage, accessibility/localization/Nosotros/WhatsApp, MVP scope with no out-of-scope features), confirm contract matches implementation, and update `plan.md` Complexity Tracking only if any justified deviation exists

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately (`T001` first, then `T002`–`T005` distinct files)
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS all user stories**
  - Domain/test chain: `T006`→`T009`; `T007`/`T008` support tests; `T010`→`T011`; `T012`/`T013`→`T014`; `T015`→`T016`; `T017`→`T018`
  - Frontend chain: `T019`→`T020`/`T021`; `T022`→`T023`
- **User Stories (Phase 3–7)**: All depend on Foundational; sequential in priority order for single team, parallelizable per module/file with multiple devs
  - US1 `T024`–`T033` → US2 `T034`–`T048` → US3 `T049`–`T055` → US4 `T056`–`T067` → US5 `T068`–`T085`
- **Polish (Phase 8)**: Depends on all desired stories complete (`T086`–`T095`)

### Within Each User Story

- Test tasks FIRST; run and confirm failure before implementation
- Backend: domain helpers/schemas → services/repositories → Route Handlers
- Frontend: API/hooks → components → page integration → shared file wiring (sequential when touching shared files)
- E2E after backend + frontend integration; story complete and validated before next priority unless parallelized

### User Story Integration Points

- **US1 (P1)**: After Foundational — owns catalog service/routes and storefront/About UI; no story dependency.
- **US2 (P1)**: After Foundational — integrates with US1 (`ProductDetailDialog`/`MenuPage` add-to-cart, `StoreHeader` cart trigger in T046); owns ordering service/route, cart, checkout, QR/proof, webhook, WhatsApp.
- **US3 (P2)**: After Foundational — consumes US2 orders; owns tracking projection/route/UI; E2E uses direct DB fixture for admin-like updates until US4.
- **US4 (P2)**: After Foundational — depends on US2 `state-machine`/orders schema and foundation admin auth; owns admin orders service/routes, protected layout/nav, board/detail UI.
- **US5 (P3)**: After Foundational — owns admin menu/settings/QR service/routes/UI and global delivery banner; meaningful integration tests rely on US1/US2 public behavior.

### Parallel Opportunities

- Setup: `T002`–`T005` [P] after `T001`
- Foundational: `T006`, `T007`, `T008`, `T010`, `T013`, `T015`, `T017`, `T019`, `T020`, `T021` are [P] on distinct files; backend and frontend streams concurrent
- US1: `T024`–`T026` [P] tests; `T028`–`T030`, `T032` [P] after corresponding backend/UI foundations; `T033` last
- US2: `T034`–`T039` [P] tests; `T043`–`T045` [P] frontend; `T046`/`T047` sequential after US1 components; `T048` last
- US3: `T049`–`T051` [P] tests; `T053`/`T054` [P] after `T052`; `T055` last
- US4: `T056`–`T059` [P] tests; `T062`–`T064` [P] after `T060`/`T061`; `T065`/`T066` sequential; `T067` last
- US5: `T068`–`T073` [P] tests; `T078`/`T079`/`T081` [P] after services/routes; `T080`/`T082`/`T083` sequential shared files; `T084`/`T085` after UI
- Polish: `T086`–`T093` [P] mostly distinct (coordinate shared component edits for T086/T087/T091)

### Parallel Example: User Story 2

```bash
# Launch all US2 test tasks together (must fail before implementation):
Task: "T034 Unit tests for pricing, order-number, whatsapp"
Task: "T035 Contract tests for POST /api/orders multipart"
Task: "T036 API route tests for order creation, proof upload, delivery/hours gating"
Task: "T037 API tests for Make webhook skip/failure/payload"
Task: "T038 Frontend cart logic/store unit tests"
Task: "T039 Checkout/QR proof/confirmation component tests"

# After backend T040–T042 and frontend T043–T045:
Task: "T046 Wire add-to-cart and cart drawer into storefront"
Task: "T047 Implement checkout, QR panel, proof upload, confirmation, WhatsApp button"
```

### Parallel Example: User Story 5

```bash
# Tests first:
Task: "T068 Delivery-warnings and price-input unit tests"
Task: "T069 Contract tests for admin menu/settings/payment-qr"
Task: "T070 API tests for admin menu CRUD/archive/availability"
Task: "T071 API tests for settings, WhatsApp normalization, delivery toggle/warnings"
Task: "T072 API tests for QR upload/replace/failure"
Task: "T073 Component tests for admin menu/settings/delivery banner"

# After backend services/routes T074–T077:
Task: "T078 Frontend admin-menu API/hooks + priceInput.ts"
Task: "T079 Admin menu form/toggle components"
Task: "T081 Admin settings API/hooks + components"
```

---

## Implementation Strategy

### MVP First (User Story 1 + User Story 2)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories; includes Supabase migration/storage/RLS, domain kernel, admin auth foundation, app shell)
3. Complete Phase 3: User Story 1 (menu/storefront/hours/Nosotros)
4. Complete Phase 4: User Story 2 (cart, checkout, delivery gating, QR + proof upload, Make webhook, WhatsApp, confirmation)
5. **STOP and VALIDATE**: Quickstart V1–V3, all unit/contract/API/component/E2E tests, axe checks
6. Deploy/demo MVP on Vercel + Supabase

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. US1 → independently test → menu/storefront live
3. US2 → independently test → ordering + QR payments + webhook + WhatsApp live (MVP)
4. US3 → independently test → customer tracking live
5. US4 → independently test → admin order board + proof verification live (full operation)
6. US5 → independently test → admin menu/settings/delivery toggle/QR upload/creator live
7. Polish → accessibility/security/observability/performance/docs gates pass

### Parallel Team Strategy

With multiple developers after Foundational:

- Developer A: US1 catalog/storefront + About → US2 backend ordering service/route/webhook
- Developer B: US2 frontend cart/checkout/QR/confirmation → US3 tracking
- Developer C: US4 admin auth/board → US5 admin menu/settings (coordinate shared `AdminLayout.tsx`, `MenuPage.tsx`, `ProductDetailDialog.tsx`, `StoreHeader.tsx` ordering)

---

## Notes

- `[P]` tasks = different files, no dependency on incomplete tasks; tasks touching shared files (`src/app/layout.tsx`, `src/modules/catalog/components/MenuPage.tsx`, `ProductDetailDialog.tsx`, `StoreHeader.tsx`, `src/modules/admin-shell/components/AdminLayout.tsx`, contract test files extended per story) are sequential
- `[Story]` labels map tasks to US1–US5; setup/foundational/polish carry none
- **Tests-first is mandatory** (constitution Principle II): run new tests and observe failure before implementation
- **Field-constraint coverage**: every constrained field in `data-model.md` is cited in T012 (SQL migration) and re-cited in the story/domain task that enforces it (`T009`, `T016`, `T027`, `T041`, `T052`, `T060`, `T070`, `T071`, `T072`, `T074`, `T076`)
- **Integration-rule coverage**: business hours, delivery warnings, storage buckets/TTLs, Make webhook payload/timeout, WhatsApp template, env scopes are specified in `contracts/integrations.md` and implemented/tested in `T009`, `T037`, `T040`, `T041`, `T068`, `T072`, `T074`, `T076`, `T083`, `T088`
- **Out of scope** (do NOT add): payment gateway/API integration, delivery routing/fees, customer accounts/passwords, loyalty, promotions, multi-branch, SMS/email, WebSockets/SSE, native apps, product image uploads
- Commit after each task or logical group; stop at any checkpoint to validate a story independently

## Task Summary

| Phase | Tasks | Count |
|-------|-------|-------|
| Phase 1: Setup | T001–T005 | 5 |
| Phase 2: Foundational | T006–T023 | 18 |
| Phase 3: US1 (P1, M1) | T024–T033 | 10 |
| Phase 4: US2 (P1, M2) | T034–T048 | 15 |
| Phase 5: US3 (P2, M3) | T049–T055 | 7 |
| Phase 6: US4 (P2, M4) | T056–T067 | 12 |
| Phase 7: US5 (P3, M5) | T068–T085 | 18 |
| Phase 8: Polish | T086–T095 | 10 |
| **Total** | **T001–T095** | **95** |

- **MVP scope**: Phase 1 + Phase 2 + US1 + US2 (`T001`–`T048`; 48 tasks) delivers browse → configure → cart → checkout (cash/QR proof, pickup/delivery gating) → confirmation/WhatsApp/webhook.
- **Suggested first release increments**: MVP (`T001`–`T048`), then US3 + US4 (`T049`–`T067`) for full shop operation, then US5 + Polish (`T068`–`T095`).
