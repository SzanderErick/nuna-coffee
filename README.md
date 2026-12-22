# Nuna Coffee — MVP

Web app for **Nuna Coffee**, a single-branch specialty coffee shop in Potosí, Bolivia
(Renato Prada 20, entre Eduardo Pérez y G. Pacheco).

- **Stack**: Next.js 15 (App Router) + TypeScript + Tailwind CSS v4, ready for Vercel
- **Backend services**: Supabase (PostgreSQL + RLS, Auth for Admin only, Storage for payment QR and
  private payment proofs)
- **Automation**: server-side Make webhook (`MAKE_WEBHOOK_URL`, optional in development)

## Features

- Public digital menu with categories, accent-insensitive search, product options (SINGLE/MULTI,
  required, defaults, Bs price deltas), sold-out states.
- Live store status from an admin-editable weekly schedule (default **09:00–12:00 and
  16:00–21:00**, `America/La_Paz`, UTC-4), Potosí address, admin-editable WhatsApp reception number,
  delivery availability, manual Abierta/Cerrada override and temporary test-mode override.
- Guest checkout (no customer accounts): full name + surname (at least two words), WhatsApp phone,
  delivery reference when delivery is enabled (pickup time is confirmed by the store and stored as
  "Por confirmar"), notes, mandatory real-data confirmation checkbox, payment method:
  - **Cash on pickup** (`CASH_ON_PICKUP`), or
  - **QR** (`QR`): shows the admin-managed QR image, exact total in Bs, and requires a proof image
    via "Ya pagué - Enviar comprobante" (JPG/PNG/WebP ≤ 5 MB).
- Persisted browser cart, server-authoritative pricing/availability, atomic daily order numbering
  (`N-YYYYMMDD-NNN`), private tracking tokens, order snapshots.
- Make webhook triggered server-side from `POST /api/orders`; errors/timeouts/empty env never fail an
  order.
- Confirmation with tracking link and WhatsApp button with prefilled message to the store number.
- Public order tracking page `/order/[trackingToken]` with timeline, polling, payment labels,
  resilient error handling, and a WhatsApp contact button with a fulfillment-aware prefilled
  message.
- "Mis pedidos" (`/mis-pedidos`): device-local saved order list (no customer account), tracking
  links, and manual search by order number or tracking token.
- Admin pickup alert "Confirma la hora de recojo" with inline confirmation/edit of the estimated
  pickup time.
- Admin-only panel (Supabase Auth):
  - `/admin/login`
  - `/admin/orders` and `/admin/orders/[orderId]`: live board (5 s polling), QR proof viewer via
    short-lived signed URLs (≤ 10 min), state machine transitions, cancellation with reason, payment
    verification, audit history. Eligible history orders (`COMPLETED` + `PAID` or `CANCELLED`) can be permanently deleted one by
    one or via "Vaciar historial completado" (removes proofs from Storage best-effort and cascades
    items/options/status events); active orders (RECEIVED/PREPARING/READY) keep cancel-with-reason
    only.
  - `/admin/menu`: categories/products/option groups/options CRUD with confirmed permanent delete actions (category delete returns `409 CATEGORY_HAS_PRODUCTS` when it has products; product/option-group/option deletes preserve order snapshots), availability toggles, and public menu refresh. Product photos are selected from gallery/camera (`accept="image/*"`), compressed in-browser to WebP/JPEG (max 1200 px, quality ~0.82), uploaded to the public `product-images` bucket, and old files are cleaned up best-effort; external image URLs remain available as a secondary option.
  - `/admin/settings`: store name, WhatsApp reception number, live Abierta/Cerrada switch
    (persisted as `store_status`: AUTO / OPEN / CLOSED), weekly business-hours editor per weekday
    (`America/La_Paz`; closed days and up to two shifts/day), explicit temporary
    "Forzar apertura para pruebas (temporal)" / "Ignorar horario en checkout" test-mode override,
    delivery ON/OFF toggle with reminder banner (delivery ON outside business hours or > 4 hours),
    single payment QR image upload/replace, creator profile for `/nosotros`. The admin header shows
    a quick live store status indicator (Abierta/Cerrada and Modo prueba).
- Public `/nosotros` with brand story and "Perfil del Creador".

## Repository Layout

```text
src/app/                 Next.js pages + API Route Handlers
src/modules/             Feature modules (catalog, about, cart, ordering, tracking, admin-*)
src/lib/                 Domain logic (hours, pricing, state machine, delivery warnings, whatsapp),
                         API helpers, Supabase clients/storage, es-BO copy
supabase/migrations/     0001_init.sql — tables, CHECKs, RLS, storage buckets, order RPCs;
                         0002_product_images.sql; 0003_store_hours_controls.sql (store toggle/schedule/test mode)
scripts/seed.ts          Idempotent seed (menu, store settings, local admin)
tests/                   Vitest unit, API route, contract, and component tests
e2e/                     Playwright E2E specs (gated by E2E_LIVE=1)
specs/001-nuna-coffee-mvp/  Spec Kit artifacts (spec, plan, data model, contracts, tasks)
```

## Local Setup

Prerequisites: Node.js 22 LTS, npm 10+, Docker (for Supabase CLI local stack), Supabase CLI.

```bash
npm install
supabase start                      # local Postgres, Auth, Storage, Studio
cp .env.example .env.local          # fill values from `supabase status`
supabase db reset                   # applies supabase/migrations/0001_init.sql
npm run db:seed                     # idempotent seed + local admin user
npm run dev                         # http://localhost:3000
```

### Environment Variables (`.env.local`; never commit)

| Variable | Scope | Required | Notes |
|----------|-------|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | public | Yes (runtime) | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Yes (runtime) | Safe anon key (RLS denies table access) |
| `NEXT_PUBLIC_SITE_URL` | public | Recommended | Base URL for tracking/webhook/WhatsApp links |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | Yes (runtime) | Used for DB writes, storage, signed URLs; never expose |
| `MAKE_WEBHOOK_URL` | server-only | No | Empty = skipped; failures never fail orders |
| `ADMIN_EMAILS` | server-only | No | Optional comma-separated admin allowlist |
| `LOG_LEVEL` | server-only | No | `info` default; `silent` in tests |
| `SEED_WHATSAPP_NUMBER` | seed only | Local | Valid `+591` + 7–8 digits |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | seed/E2E only | Local | Local admin credentials |

Builds do **not** require live Supabase or Make env vars; missing runtime config yields safe API
errors (health reports `degraded`) instead of crashing during build.

### Local Admin

`npm run db:seed` creates the local Supabase Auth admin using `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` (defaults in `.env.example` are local-only). Sign in at `/admin/login`.
Public customer sign-up/login does not exist.

## Scripts

```bash
npm run dev          # Next.js dev server
npm run build        # production build
npm run start        # production server
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest unit + API + contract + component suites
npm run test:e2e     # Playwright (needs E2E_LIVE=1 + seeded local Supabase + running app)
npm run db:seed      # idempotent seed
npm run db:reset     # supabase db reset (local)
```

## Supabase Setup (Hosted / Production)

1. Create a Supabase project.
2. Apply migrations: `supabase db push` (or execute `supabase/migrations/0001_init.sql`,
   `0002_product_images.sql`, and `0003_store_hours_controls.sql`). This creates tables, RLS
   policies, RPCs (`create_order`, `transition_order`), and storage buckets: `payment-qr` (public
   read), `payment-proofs` (private), and `product-images` (public read; writes only through the
   authenticated admin API using the server-only service role key). `0003_store_hours_controls.sql`
   adds `store_status`, `business_hours` and `test_mode_force_open` to `store_settings`; apply it
   before deploying the admin store controls.
3. Authentication → Providers → Email: disable "Allow new users to sign up"; create the admin user
   manually (Authentication → Users → Add user) or via Admin API.
4. Set server-only env vars (`SUPABASE_SERVICE_ROLE_KEY`, optional `MAKE_WEBHOOK_URL`,
   `ADMIN_EMAILS`) and public vars in Vercel. Never prefix the service-role key with `NEXT_PUBLIC_`.
5. Storage buckets are created by the migration; verify `payment-qr` is public and `payment-proofs`
   is private with no public object policies.

## Vercel Deployment

1. Import the repository into Vercel (framework auto-detects Next.js).
2. Add the environment variables from the table above (Production/Preview as needed).
3. Deploy with the default `next build` command; API Route Handlers run on the Node.js runtime.
4. Visit `/api/health` to confirm `status: "ok"` and `db: "ok"`.

## Business Rules Reference

- Store hours: weekly per-day schedule in `America/La_Paz` (UTC-4), default `09:00–12:00` and
  `16:00–21:00` every day. `storeStatus = AUTO` follows the schedule; `OPEN`/`CLOSED` are manual
  overrides; `testModeForceOpen = true` (temporary test/demo mode) forces ordering at any time.
  In AUTO, ordering requires `acceptingOrders = true` AND the current time inside the schedule.
  Public store status and checkout read fresh DB state (no-store fetch, polling, no sticky cache).
- Delivery: `DELIVERY` only allowed when `deliveryEnabled = true`; `deliveryEnabledAt` set on
  OFF→ON, kept on idempotent ON, cleared on OFF. Warnings:
  `OUTSIDE_BUSINESS_HOURS`, `ENABLED_OVER_4_HOURS` (strictly > 4 h).
- QR: requires configured QR image (`paymentQrImagePath`) and valid proof file
  (JPG/PNG/WebP, > 0 bytes, ≤ 5 MiB). Cash orders reject proof files.
- Order status: `RECEIVED → PREPARING → READY → COMPLETED`; cancellation allowed from
  `RECEIVED`/`PREPARING`/`READY` with a mandatory reason 1–200 chars.
- Payment status: cash starts `UNPAID`; QR starts `PAYMENT_SUBMITTED`; admin toggles `PAID`/`UNPAID`
  (cancelled orders cannot be changed).
- Full contracts: `specs/001-nuna-coffee-mvp/contracts/openapi.yaml`,
  `contracts/order-lifecycle.md`, `contracts/integrations.md`, and
  `specs/001-nuna-coffee-mvp/quickstart.md`.
