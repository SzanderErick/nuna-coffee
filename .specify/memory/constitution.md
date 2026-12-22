<!--
Sync Impact Report
==================
Version change: 1.0.0 → 2.0.0 (MAJOR — principles and platform constraints materially redefined
per confirmed product requirements: Next.js/Supabase/Vercel stack, admin-only Supabase Auth,
delivery toggle, QR payment + proof uploads, server-side Make webhook, business hours, WhatsApp
handoff, and "Nosotros / Perfil del Creador").
Modified principles:
  - I. Modular, Contract-Driven Architecture (Next.js App Router module boundaries; Supabase)
  - II. Verification First (NON-NEGOTIABLE) (unchanged obligation, updated stack testing)
  - III. Server-Authoritative Business Rules (adds store hours, delivery toggle, QR/proof, webhook)
  - IV. Security and Privacy by Default (Supabase Auth admin-only, Storage bucket rules, service role)
  - V. Mobile-First, Accessible, Local-First Experience (Potosí address, hours, WhatsApp, Nosotros)
  - VI. MVP Simplicity and YAGNI (stack now Next.js + Supabase + Vercel + optional Make webhook)
Added sections: none (headings preserved)
Removed sections: none
Templates requiring updates: none (plan/tasks templates read this file at runtime)
Deferred TODOs: none
-->

# Nuna Coffee Constitution

## Core Principles

### I. Modular, Contract-Driven Architecture

Every capability MUST be delivered as a vertical module inside the single Next.js (App Router)
application: catalog/storefront (including "Nosotros / Perfil del Creador"), cart/ordering,
tracking, admin orders, admin menu, and admin settings. The API contract in
`specs/<feature>/contracts/openapi.yaml` (plus integration rules in
`specs/<feature>/contracts/integrations.md`) is the single source of truth for the HTTP interface:
contract changes MUST be made before or together with route-handler and UI changes. Modules MUST
keep clear boundaries under `src/modules/` and share only `src/lib/` utilities and public module
services; server-only Supabase access MUST live under `src/lib/supabase/` and `src/app/api/` and
MUST NEVER be imported into client components.

**Rationale**: Nuna Coffee's MVP grows feature by feature. Explicit module boundaries and a
contract-first interface keep changes independently testable and prevent UI code from depending on
database internals or privileged server code.

### II. Verification First (NON-NEGOTIABLE)

Automated tests are mandatory and MUST be written before the implementation they verify: contract
tests for every HTTP endpoint, route-handler/API tests for pricing, hours, delivery, QR proof
uploads, webhook non-blocking behavior, availability, and status transitions, and component tests
for customer and admin flows. Critical journeys (browse → checkout → QR/cash order → track, admin
order board progression, admin settings/delivery toggle/QR upload) MUST have end-to-end coverage.
Every bug fix MUST begin with a failing regression test. Lint, type-check, and all test suites MUST
pass before a task is marked complete. A feature without passing automated verification is not
done, regardless of demo behavior.

**Rationale**: Order totals, store hours, delivery availability, payment proof handling, and
status transitions are business-critical and easy to break silently. Tests are the executable
definition of the contract and of the user's acceptance scenarios.

### III. Server-Authoritative Business Rules

Clients MUST be treated as untrusted display layers. The server MUST recompute all prices, option
deltas, quantities, and order totals from stored menu data; it MUST validate at order creation:
store hours (`09:00–12:00` and `16:00–21:00` in `America/La_Paz`, UTC-4) with the `acceptingOrders`
toggle, delivery availability (`deliveryEnabled`), fulfillment-specific fields (`pickupTime` for
`PICKUP`, `deliveryReference` for `DELIVERY`), payment method (`CASH_ON_PICKUP` or `QR`), product
and option availability, required selection rules, and payment proof file requirements. QR orders
MUST be rejected when no QR image is configured or no valid proof image is supplied. All order
status changes MUST pass through the explicit state machine (`RECEIVED → PREPARING → READY →
COMPLETED`, with `CANCELLED` allowed only from `RECEIVED`, `PREPARING`, or `READY` with a required
reason) and MUST be persisted with an audit event. Order numbers MUST be generated atomically and
never reused. Orders MUST snapshot product and option names and prices so later menu edits never
alter historical records. The Make webhook (`MAKE_WEBHOOK_URL`) MUST be invoked server-side from
`POST /api/orders` after a successful order/proof submission, MUST be skipped without failing when
the URL is empty in development, and MUST NEVER fail or roll back a successfully created order.

**Rationale**: Menu prices, store schedule, delivery availability, and payment proof drive money
and customer trust. Enforcing invariants in one server-side place makes them testable and
consistent across customers, admins, webhooks, and future clients.

### IV. Security and Privacy by Default

Supabase Auth is for **Admin only**: customers MUST NOT create accounts or passwords in the MVP.
Admin-only routes and UI MUST require an authenticated Supabase Auth admin session verified
server-side; public customer flows MUST remain guest-only. Supabase Auth sign-ups MUST be disabled
and admin accounts provisioned manually (optionally restricted by an `ADMIN_EMAILS` allowlist).
Admin authorization MUST be enforced server-side on every `/api/admin/*` handler and protected admin
route. Customer tracking MUST use unguessable high-entropy tokens, never sequential order numbers;
public endpoints MUST NOT expose customer phone numbers, order lists, payment proof files, or admin
data. The Supabase service-role key and `MAKE_WEBHOOK_URL` MUST be server-only environment variables
and MUST NEVER be exposed to the browser. Payment QR images reside in the public-read
`payment-qr` Storage bucket; payment proofs reside in the private `payment-proofs` bucket and are
accessible only to authenticated admins via short-lived signed URLs. All input MUST be validated and
length/size-bounded at the HTTP boundary (including uploaded file MIME type and ≤ 5 MB size); table
access MUST use RLS enabled with no anonymous table access; secrets MUST come from environment
variables; `.env` files MUST NOT be committed. Authentication, order creation, uploads, and tracking
lookups MUST be rate-limited. Only the minimum personal data needed to fulfill an order (customer
name and WhatsApp phone) MAY be collected.

**Rationale**: Even a small coffee-shop app handles personal data, payment proofs, and admin actions.
Secure defaults cost little now and prevent costly redesigns later.

### V. Mobile-First, Accessible, Local-First Experience

Customer-facing flows MUST be mobile-first and usable from 360 px viewport width upward, and all
customer and admin interfaces MUST meet WCAG 2.1 AA (semantic landmarks, keyboard operation,
visible focus, labeled controls, announced errors, AA contrast). UI copy MUST be in Bolivian Spanish
(`es-BO`); prices MUST be stored as integer centavos and displayed in Bolivian bolivianos
(`Bs 25.00`); business timestamps MUST use `America/La_Paz` (UTC-4). Store details MUST be displayed
consistently: Nuna Coffee, single branch at "Renato Prada 20, entre Eduardo Pérez y G. Pacheco",
Potosí, Bolivia; hours 09:00–12:00 and 16:00–21:00 with live open/closed status; a WhatsApp button
with a prefilled message to the admin-editable reception number; and a "Nosotros / Perfil del
Creador" section. Checkout MUST present the QR image, exact BOB total, and "Ya pagué - Enviar
comprobante" proof upload for QR payments. Loading, empty, error, closed-store, delivery-unavailable,
and offline/retry states MUST be explicit; polling failures MUST degrade gracefully with a manual
retry rather than a blank screen.

**Rationale**: Customers order from phones in Potosí, often on limited bandwidth. Accessible, local,
and explicit interfaces serve every customer and reduce support burden, while the creator section
gives the brand its identity.

### VI. MVP Simplicity and YAGNI

The MVP MUST include only: the public menu/storefront with "Nosotros / Perfil del Creador", guest
cart/checkout (pickup or delivery, cash on pickup or QR with proof upload), order tracking, admin
order board, admin menu management, and admin settings (store name, WhatsApp number, accepting
orders, delivery toggle with reminder warnings, QR image upload/replace, creator profile). Online
payment gateways, delivery routing/tracking integrations, native mobile apps, customer accounts,
loyalty, promotions, multi-branch support, SMS/email notifications, and real-time push transports
(WebSockets/SSE) are out of scope. The implementation MUST use the confirmed stack: Next.js (App
Router) + TypeScript + Tailwind CSS deployed on Vercel; Supabase (PostgreSQL, Auth for Admin only,
Storage for QR image and payment proofs); a server-side Make webhook (`MAKE_WEBHOOK_URL`) that is
optional in development; and polling with a ≤ 10 second visibility target. Any added complexity or
dependency MUST be justified in the plan's Complexity Tracking table.

**Rationale**: A single-branch café needs a reliable ordering loop, not a platform. Next.js on
Vercel plus Supabase provides managed hosting, auth, database, and storage with minimal
operational overhead, and polling meets the stated scale with simple testing.

## Technology & Platform Constraints

- **Application**: Single Next.js (App Router) application in TypeScript strict mode + Tailwind
  CSS, deployable to Vercel; route handlers under `src/app/api/**/route.ts`; server components by
  default where possible; no separate backend/frontend packages.
- **Database & Auth**: Supabase PostgreSQL via `@supabase/supabase-js` and `@supabase/ssr`;
  SQL migrations under `supabase/migrations/`; RLS enabled on all application tables with no public
  table access; Supabase Auth email/password for Admin only (public sign-up disabled); admin
  session cookies managed by `@supabase/ssr`; service-role key used only in server code.
- **Storage**: Supabase Storage bucket `payment-qr` (public read; single admin-managed image,
  jpeg/png/webp ≤ 5 MB) and bucket `payment-proofs` (private; server-side uploads on QR order
  creation, jpeg/png/webp ≤ 5 MB; admin access only via short-lived signed URLs ≤ 10 minutes).
- **Automation**: Server-side POST to `MAKE_WEBHOOK_URL` on successful `POST /api/orders`
  (order/proof submission), JSON payload per `contracts/integrations.md`, timeout ≤ 3 seconds;
  skipped when unset; failures logged and never surfaced as order failures.
- **Frontend**: React 19 (via Next.js), TanStack Query for polling/data fetching, Radix primitives
  for accessible dialogs/selects/tabs, React Hook Form + Zod for forms, Tailwind CSS design tokens.
- **Data**: Money as integer centavos (`BOB`); timestamps stored in UTC and rendered in
  `America/La_Paz` (UTC-4); fixed business hours `09:00–12:00` and `16:00–21:00`; order numbers
  `N-YYYYMMDD-NNN` by business date; tracking tokens ≥ 128 bits base64url.
- **API**: REST over JSON under `/api` (except `multipart/form-data` for order creation with proof
  and QR upload), documented in OpenAPI 3.1; errors returned as
  `{ "error": { "code": string, "message": string, "fieldErrors"?: object, "details"?: object } }`
  with stable codes and Spanish messages.
- **Quality tooling**: ESLint + Prettier, `tsc --noEmit`, Vitest, React Testing Library, MSW,
  Playwright, axe-core accessibility checks, and OpenAPI response validation.

## Development Workflow & Quality Gates

1. **Spec Kit flow**: work proceeds constitution → specify → plan → tasks → implement. Every feature
   or module spec MUST trace to user stories with priorities and measurable success criteria.
2. **Plan gate**: each plan MUST include a Constitution Check covering all six principles before
   Phase 0 and after Phase 1; violations are allowed only when justified in Complexity Tracking.
3. **Task gate**: every user story MUST have an independently testable phase with test tasks before
   implementation tasks; every constrained data field and storage/integration rule MUST be traceable
   from `data-model.md` / `contracts/integrations.md` into at least one implementing task.
4. **Definition of done**: code implemented, tests written first and passing, lint/type-check clean,
   contract updated, accessibility checks passing, and task checkboxes updated.
5. **Reviews**: reviewers verify constitution compliance, absence of out-of-scope features, and that
   no module boundaries, server-only boundaries, or security rules were bypassed.

## Governance

This constitution supersedes all other development practices for Nuna Coffee. Amendments MUST be
proposed in writing with rationale, reviewed, approved by the project maintainer, and recorded in
`.specify/memory/constitution.md` with an updated Sync Impact Report. Versioning follows semantic
versioning: MAJOR for incompatible principle removals or redefinitions, MINOR for new principles or
materially expanded guidance, PATCH for clarifications that do not change obligations. All plans,
tasks, and reviews MUST verify compliance with this constitution; non-compliance MUST be fixed or
explicitly justified in the plan's Complexity Tracking table. Runtime development guidance lives in
`specs/<feature>/plan.md`, `specs/<feature>/tasks.md`, and module specs under
`specs/<feature>/modules/`.

**Version**: 2.0.0 | **Ratified**: 2026-12-22 | **Last Amended**: 2026-12-22
