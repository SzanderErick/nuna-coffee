# Quickstart & Validation Guide — Nuna Coffee MVP

**Feature**: `001-nuna-coffee-mvp` · **Date**: 2026-12-22
**Related**: [plan.md](./plan.md) · [data-model.md](./data-model.md) · [contracts/openapi.yaml](./contracts/openapi.yaml) · [contracts/order-lifecycle.md](./contracts/order-lifecycle.md) · [contracts/integrations.md](./contracts/integrations.md) · [tasks.md](./tasks.md)

> This is a validation/run guide for after `/speckit-implement`. No application source exists yet.
> All commands, paths, and environment variables below are the target contract for implementation.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS → deployed on Vercel
- Supabase: PostgreSQL (SQL migrations), Auth (Admin only), Storage (`payment-qr` public,
  `payment-proofs` private)
- Server-side Make webhook (`MAKE_WEBHOOK_URL`, optional in development)
- Local Supabase CLI stack for development, integration, and E2E

## Prerequisites

- Node.js 22 LTS and npm 10+
- Docker Desktop/runtime (for Supabase CLI local stack)
- Supabase CLI (`supabase` available via `npx supabase` or global install)
- macOS or Linux shell
- Playwright browsers installed via `npx playwright install chromium`

## Environment Variables (`.env.local`, never commit)

| Variable | Scope | Required | Example / Rule |
|----------|-------|----------|----------------|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Yes | `supabase start` output API URL (e.g., `http://127.0.0.1:54321`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | Yes | `supabase status` anon key (safe; RLS denies table access) |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | Yes | `supabase status` service_role key; never `NEXT_PUBLIC_*`, never client bundle |
| `MAKE_WEBHOOK_URL` | server-only | No | Leave empty in dev to skip; or point to local test receiver / Make webhook URL |
| `NEXT_PUBLIC_SITE_URL` | client + server | Recommended | `http://localhost:3000` locally; Vercel URL in production |
| `ADMIN_EMAILS` | server-only | No | Optional comma-separated allowlist of admin emails; unset = any authenticated Supabase user |
| `LOG_LEVEL` | server-only | No | `info` default; `warn`/`silent` in tests |
| `SEED_WHATSAPP_NUMBER` | seed script only | Local/E2E | Valid Bolivian number, e.g., `+59171234567` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | seed script / E2E only | Local/E2E | Local Supabase Auth admin; e.g., `admin@nunacoffee.local` + local-only password ≥ 12 chars |

## First-Time Setup Commands (target scripts from plan §Project Structure)

```bash
npm install                    # install Next.js/Supabase/test dependencies
supabase start                 # start local Postgres, Auth, Storage, Studio
cp .env.example .env.local     # fill from `supabase status` (API URL, anon key, service_role key)
supabase db reset              # apply supabase/migrations/0001_init.sql (tables, RLS, buckets, RPC)
npm run db:seed                # idempotent seed: menu, store_settings, local admin via Auth admin API
npm run dev                    # Next.js on http://localhost:3000
```

Notes:
- Local admin login uses `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`; passwords are hashed and stored by
  Supabase Auth, never in application tables.
- For a hosted Supabase project: disable public sign-up (Authentication → Providers → Email → disable
  "Allow new users to sign up"), run migrations (`supabase db push` or SQL editor), create the admin
  user manually, create the two storage buckets/policies via the migration, and set Vercel env vars.
- Verify server-only key isolation: `grep -r SUPABASE_SERVICE_ROLE_KEY` should never appear under
  `NEXT_PUBLIC_` or client component imports.

Quality gates:

```bash
npm run lint
npm run typecheck
npm run test                   # Vitest: unit + API route + contract + component suites
npm run test:e2e               # Playwright: local Supabase + seeded data + Make webhook stub
npm run build                  # production build (Next.js on Vercel)
```

## Manual Validation Scenarios

### V1 — Menu, live store status, hours, WhatsApp, and Nosotros (US1 / M1)

1. Open `http://localhost:3000/` at 360 px width. Confirm header/banner shows "Nuna Coffee", address
   "Renato Prada 20, entre Eduardo Pérez y G. Pacheco", hours "09:00–12:00 y 16:00–21:00", live
   open/closed badge, seeded WhatsApp number, and delivery availability ("Solo recojo" when OFF).
2. Verify open/closed at multiple local times (`America/La_Paz`, UTC-4): 10:30 open, 13:00 closed,
   09:00/16:00 open, 12:00/21:00 closed (unit tests + controlled clock in local/E2E).
3. Search `cafe` → "Café del Día" appears (accent-insensitive); search `zzz` → "No encontramos
   productos" empty state.
4. Open "Latte": required `SINGLE` "Tamaño" (Regular preselected), optional `MULTI` "Extras" capped
   at 2; selecting Grande updates price from Bs 20.00 to Bs 25.00; unavailable option/product show
   "Agotado" and cannot be selected/added.
5. Open `/nosotros`: confirm brand story, address/hours/contact, and "Perfil del Creador" section
   with creator name/bio from settings.
6. Keyboard-only navigation + axe check → zero critical/serious violations.

### V2 — Pickup order with cash on pickup (US2 / M2)

1. Add configured Latte ×2 + food, reload page → cart persists (`localStorage` `nuna.cart.v1`).
2. Checkout: verify delivery is not offered while admin delivery is OFF; enter name "Ana Quispe",
   phone `71234567`, select `PICKUP`, pickup time `10:30`, note "Sin azúcar", payment method
   "Efectivo al recoger" (no proof upload shown).
3. Submit → confirmation shows order number `N-YYYYMMDD-NNN`, status "Recibido", payment "Pendiente
   de pago", items/options, total `Bs`, pickup time, tracking link `/order/<token>`, and a WhatsApp
   button linking to `https://wa.me/59171234567?text=<prefilled Spanish message>`; cart cleared.
4. With local Make stub configured (`MAKE_WEBHOOK_URL=http://localhost:<port>/hook`), verify exactly
   one `order.created` JSON POST with order/proof fields and `hasPaymentProof: false`; stop stub or
   set an unreachable URL and verify a new order still returns `201` and persists (failure only
   logged). With `MAKE_WEBHOOK_URL=` empty, verify order succeeds with skip log.
5. Dine-in/table number fields do not exist; `DELIVERY` with delivery OFF via direct API returns
   `409 DELIVERY_UNAVAILABLE`, no order.
6. Closed store (mock local clock outside hours or set `acceptingOrders=false` in admin) → submit
   stale checkout → `409 STORE_CLOSED`, cart preserved. (`STORE_CLOSED` boundary behavior is
   deterministic via unit/API tests with injected clock; manual time can be simulated by temporarily
   changing local DB `acceptingOrders` for the toggle path.)

### V3 — QR payment with proof upload (US2 / M2)

1. As admin, upload a QR image in `/admin/settings` (V6) first.
2. In checkout, select "Pago por QR": confirm the QR image displays, the exact total appears (e.g.,
   "Total a pagar: Bs 33.00"), and the file input label is "Ya pagué - Enviar comprobante".
3. Submit without a file → blocked with accessible error (API `422 PROOF_REQUIRED`); submit a `.txt`
   or > 5 MB file → `422 PROOF_INVALID`; both leave cart intact and create no order.
4. Submit with a valid JPEG/PNG/WebP ≤ 5 MB → confirmation shows order number, payment status
   "Comprobante enviado", WhatsApp button "Enviar comprobante por WhatsApp"; verify in Supabase
   Storage `payment-proofs` bucket the object exists under `orders/<orderId>/...` and is not publicly
   reachable; verify DB `orders` has `payment_method=QR`, `payment_status=PAYMENT_SUBMITTED`, proof
   metadata; Make stub payload has `hasPaymentProof: true` and a signed `paymentProofUrl` (if
   configured).
5. In admin remove/replace the QR or simulate absent QR (fresh DB) → checkout disables QR with a
   clear message; direct API QR order returns `409 QR_NOT_CONFIGURED`.
6. Attach a proof file with cash payment → `422 PROOF_UNEXPECTED`, no order.
7. Tamper expected price/total via API → `409 PRICE_CHANGED` with current totals, no order.

### V4 — Delivery toggle and reminder banner (US5 / M5 + M2)

1. As admin on `/admin/settings`, toggle delivery ON → `deliveryEnabledAt` set; save; public status
   shows delivery available and checkout offers `DELIVERY` (delivery reference required 1–200 chars,
   pickup time not required). Order a delivery with cash or QR → succeeds.
2. Toggle delivery OFF → public checkout offers pickup only; direct `DELIVERY` API order →
   `409 DELIVERY_UNAVAILABLE`; `deliveryEnabledAt` null.
3. Reminder banner: with delivery ON during closed hours (`America/La_Paz` outside 09:00–12:00 /
   16:00–21:00) or with `deliveryEnabledAt` older than 4 hours (verified via unit/API time-travel
   tests and temporary local DB timestamp adjustment), every admin page shows the es-BO banner
   ("Delivery está activado fuera del horario de atención..." and/or "Delivery lleva más de 4 horas
   activado..."). With delivery ON, store open, and enabled < 4 hours ago → no banner. Toggling OFF
   hides it; toggling ON again resets the 4-hour timer.

### V5 — Admin auth, order board, proof review, transitions (US4 / M4)

1. Open `/admin/orders` unauthenticated → redirect to `/admin/login`. Wrong credentials → generic
   error; sign in with local seeded admin → lands on `/admin/orders`; `/api/admin/*` without cookies
   returns `401 UNAUTHENTICATED`.
2. Place a new customer order (cash and QR) → appears on the board within 10 s showing order number,
   elapsed time, customer name + WhatsApp phone, pickup time or delivery reference, notes,
   items/options, payment method/status, and "Ver comprobante" for QR orders.
3. Open a QR order detail → "Ver comprobante" loads the proof via signed URL; open the same signed
   URL in a new incognito window (works only while unexpired; after expiry fails closed); copy URL
   is not present in any public tracking response.
4. Advance `RECEIVED → PREPARING → READY → COMPLETED`; verify history shows events with admin email
   and `America/La_Paz` timestamps; refresh customer tracking (V3) shows updates within 10 s.
5. Cancel another order without reason → blocked (`422`); with reason "Sin insumos" → `CANCELLED`
   + audit + tracking shows reason; payment toggle on cancelled → `409 ORDER_CANCELLED`.
6. Direct invalid transition (`RECEIVED → READY`) → `409 INVALID_TRANSITION`; two browser contexts
   race → one succeeds, other shows conflict refresh notice.
7. Mark a QR order `PAID` → board/tracking show "Pagado" without changing order status; verify
   customer tracking never contains customer phone/name, proof URL, or admin email.

### V6 — Admin menu, settings, WhatsApp, QR upload, creator profile (US5 / M5)

1. `/admin/menu`: create category "Temporada" (`temporada`, order 3) and product "Latte de avena"
   (price `Bs 28.00`, required `SINGLE` "Tamaño": Regular +0, Grande +Bs 5) → public menu shows it
   ordered with "desde Bs 28.00"; orders price Bs 28.00 / Bs 33.00.
2. Edit price to `Bs 30.00` → public menu updated; past order keeps original snapshot; stale cart
   submit returns `409 PRICE_CHANGED`.
3. Toggle product/option availability off → "Agotado" publicly + checkout rejection; on → restored.
4. Archive product and category → hidden publicly; historical orders unchanged; reactivating
   restores visibility; nothing hard-deleted.
5. `/admin/settings`: change WhatsApp number to `+591 70000000` → saved normalized `+59170000000`;
   new confirmation WhatsApp buttons target that number. Invalid number → field error `422`.
6. Toggle `acceptingOrders=false` → public store shows ordering unavailable and checkout returns
   `409 STORE_CLOSED`; turn on during hours → ordering restored.
7. Upload QR image (JPEG/PNG/WebP ≤ 5 MB) → public store status shows new `paymentQrImageUrl` with
   new `paymentQrUpdatedAt`; QR checkout shows new image. Upload a replacement → previous image
   replaced; invalid/empty/>5MB file → accessible error + `422`, previous image intact; simulated
   Storage failure → `500 UPLOAD_FAILED`, previous state intact.
8. Update `creatorName`/`creatorBio` → `/nosotros` reflects changes; blank/oversized → `422`.
9. Invalid menu data (blank name, duplicate slug, price 0/> Bs 10,000/>2 decimals, negative delta,
   invalid selection rules, MULTI default, two SINGLE defaults, `javascript:` image URL) → field
   errors, nothing persisted.
10. Run `npm run db:seed` twice → counts unchanged (idempotent).

## Automated Validation Mapping

| Story | Contract tests | API route tests | Component / E2E |
|-------|----------------|-----------------|-----------------|
| US1 / M1 | `GET /api/menu`, `/api/store/status`, `/api/products/{slug}` | Visibility, ordering, hours boundaries, creator/about projections | Menu/search/product config + About + axe (`menu.spec.ts`, `accessibility.spec.ts`) |
| US2 / M2 | `POST /api/orders` 201/400/409/422/500 multipart | Pricing, tamper, cash/QR, proof upload/cleanup, delivery/hours gating, numbering, webhook skip/fail/success, WhatsApp URL | Checkout QR/proof/confirmation (`customer-order.spec.ts`) |
| US3 / M3 | `GET /api/orders/{trackingToken}` 200/404 | Privacy projection, event ordering, token errors, rate limit | Tracking polling/terminal/not-found/offline + axe (`tracking.spec.ts`) |
| US4 / M4 | Auth + admin orders/status/payment/proof responses | Auth 401/403, board ordering/pagination, transitions/concurrency, payment rules, signed URL TTL | Admin login/board/proof/detail + axe (`admin-orders.spec.ts`) |
| US5 / M5 | All admin menu/settings/payment-qr responses | Validation rules, archive semantics, snapshots, delivery warnings, QR replace/failure, creator/WhatsApp | Admin menu/settings/delivery banner/QR (`admin-menu.spec.ts`, `admin-settings.spec.ts`) |

Expected end state: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, and
`npm run build` all exit `0`, and manual scenarios V1–V6 pass.
