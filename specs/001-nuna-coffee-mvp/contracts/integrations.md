# Contract — Store Rules, Storage, Auth, Make Webhook & WhatsApp

**Feature**: `001-nuna-coffee-mvp` · **Companions**: [`openapi.yaml`](./openapi.yaml) · [`order-lifecycle.md`](./order-lifecycle.md) · **Data**: [`../data-model.md`](../data-model.md)

This file defines the cross-cutting integration contracts that are not fully expressible in OpenAPI:
business hours, delivery toggle + reminders, Supabase Auth/Storage rules, the server-side Make
webhook, and the WhatsApp prefilled message.

## 1. Store Details and Business Hours

- **Brand**: Nuna Coffee (single branch, owner's house, Potosí, Bolivia).
- **Address**: `Renato Prada 20, entre Eduardo Pérez y G. Pacheco`.
- **Timezone**: `America/La_Paz` (UTC-4, fixed offset, no DST).
- **Hours**: `09:00–12:00` and `16:00–21:00` local.
- **Open calculation** (`isOpenNow(nowUtc)`):
  1. Convert `nowUtc` to local date/time in `America/La_Paz`.
  2. Let `t = localHours * 60 + localMinutes` (seconds ignored; boundaries on exact minute).
  3. Open iff `540 ≤ t < 720` OR `960 ≤ t < 1260`.
  4. Therefore `09:00` and `16:00` are open; `12:00`, `21:00`, and everything outside are closed.
- **Ordering availability**: `orderingAvailable = StoreSettings.acceptingOrders && isOpenNow`.
  `POST /api/orders` rejects with `409 STORE_CLOSED` whenever `orderingAvailable = false`.
- **Public exposure**: `GET /api/store/status` and `GET /api/menu` include `storeName`, fixed
  `address`, `hours` (`morning {open:"09:00", close:"12:00"}`, `afternoon {open:"16:00",
  close:"21:00"}`, `timezone:"America/La_Paz"`, `utcOffset:"-04:00"`), `isOpenNow`,
  `acceptingOrders`, `orderingAvailable`, `deliveryEnabled`, `whatsappNumber`,
  `paymentQrImageUrl` (nullable), `paymentQrUpdatedAt` (nullable), and `creator { name, bio }`.

## 2. Delivery Toggle and Reminder Warnings

- `StoreSettings.deliveryEnabled` (default `false`) controls `DELIVERY` fulfillment.
  - OFF → public checkout offers `PICKUP` only; `POST /api/orders` with `DELIVERY` returns
    `409 DELIVERY_UNAVAILABLE`.
  - ON → both `PICKUP` and `DELIVERY` offered; `DELIVERY` requires `deliveryReference`;
    `PICKUP` requires `pickupTime`.
- `deliveryEnabledAt`:
  - Toggling `deliveryEnabled` from `false` → `true` sets `deliveryEnabledAt = now()`.
  - Toggling ON when already ON (idempotent PATCH with same value) **keeps** the existing timestamp
    (does not reset the timer).
  - Toggling `true` → `false` sets `deliveryEnabled` false and `deliveryEnabledAt = NULL`.
- Admin settings GET/PATCH responses include:
  - `deliveryEnabledAt` (ISO timestamp or null),
  - `isOpenNow` (server-computed for `America/La_Paz`),
  - `orderingAvailable`,
  - `deliveryWarnings`: array of codes, in this order when both apply:
    - `OUTSIDE_BUSINESS_HOURS` if `deliveryEnabled = true` AND `isOpenNow = false`;
    - `ENABLED_OVER_4_HOURS` if `deliveryEnabled = true` AND `deliveryEnabledAt != null` AND
      `now - deliveryEnabledAt > 4 hours` (strictly greater than 4h; exactly 4h is not a warning).
- **Admin banner requirement**: admin layout pages (`/admin/orders`, `/admin/orders/[orderId]`,
  `/admin/menu`, `/admin/settings`) MUST show a visible reminder banner with es-BO text when
  `deliveryWarnings` is non-empty (always visible while a warning condition holds; it disappears only
  when the underlying condition clears, e.g., delivery is turned OFF or hours/timer condition ends):
  - `OUTSIDE_BUSINESS_HOURS`: "Delivery está activado fuera del horario de atención (09:00–12:00 y
    16:00–21:00)."
  - `ENABLED_OVER_4_HOURS`: "Delivery lleva más de 4 horas activado. Verifica si aún debe estar
    disponible."
  - Both may be combined; banner includes a link to `/admin/settings` to turn delivery OFF.
  - Admin layout fetches settings on mount, on route change/focus, and every ≤ 60 s; settings
    mutation invalidates/refetches immediately.

## 3. Supabase Auth (Admin Only)

- Provider: Supabase Auth email/password via `@supabase/ssr` cookie sessions.
- Customers: **NO accounts/passwords anywhere**; guest checkout only.
- Admin provisioning: manually in Supabase dashboard/Admin API; public sign-up disabled in project
  auth settings (documented in quickstart and enforced by not exposing a sign-up endpoint).
- Server env:
  - `NEXT_PUBLIC_SUPABASE_URL` (safe public)
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (safe public; RLS denies table access)
  - `SUPABASE_SERVICE_ROLE_KEY` (server-only; never `NEXT_PUBLIC_*`)
  - `ADMIN_EMAILS` (optional server-only comma-separated allowlist; if set, authenticated users not
    listed get `403 FORBIDDEN`)
  - `NEXT_PUBLIC_SITE_URL` (public base URL for tracking/whatsapp/webhook links)
  - `MAKE_WEBHOOK_URL` (server-only, optional in development)
- Endpoints:
  - `POST /api/admin/auth/login` {email,password} → calls `signInWithPassword`, sets SSR cookies,
    returns `AdminMe {id,email}`; wrong credentials → generic `401 INVALID_CREDENTIALS`; rate-limited
    (10/min/IP).
  - `POST /api/admin/auth/logout` → clears session cookies → `204`.
  - `GET /api/admin/auth/me` → `AdminMe` or `401`.
- Verification on every `/api/admin/*` handler: create server Supabase client from request cookies,
  call `auth.getUser()`; missing/error → `401 UNAUTHENTICATED`; allowlist mismatch → `403
  FORBIDDEN`. UI guards in protected layout/middleware redirect unauthenticated users to
  `/admin/login?next=<path>`.
- Authorization header/cookie names: Supabase SSR-managed cookies (`sb-*`); OpenAPI documents them
  as `adminSession`.

## 4. Supabase Storage

| Bucket | Public | Path pattern | Allowed MIME | Size | Lifecycle |
|--------|--------|--------------|--------------|------|-----------|
| `payment-qr` | Yes (public read) | `current.<ext>` — single current object | `image/jpeg`, `image/png`, `image/webp` | 1 byte–5,242,880 bytes (5 MiB) | Admin `POST /api/admin/payment-qr` (multipart `file`) validates file, uploads with `upsert` using service-role, updates `StoreSettings.paymentQrImagePath/paymentQrImageUrl/paymentQrUpdatedAt/updatedAt/updatedByAuthUserId`; response `PaymentQrResponse`. Previous object/URL replaced; state unchanged on failure. |
| `payment-proofs` | No (private) | `orders/{orderId}/{uuid}.{ext}` | `image/jpeg`, `image/png`, `image/webp` | 1 byte–5,242,880 bytes (5 MiB) | Server uploads during QR order creation after validation; path/MIME/size/uploadedAt stored on `Order`. On DB failure delete object best-effort. Admin reads only via signed URL generated on `GET /api/admin/orders/{orderId}` with TTL 600 s max. |

RLS/storage policies (created in `supabase/migrations/`):
- All application tables: RLS enabled; no policies for `anon`; no policies for non-admin
  `authenticated`; only service role (server) accesses data.
- `storage.buckets`: insert both buckets (`payment-qr` public=true, `payment-proofs` public=false).
- `storage.objects`: `payment-qr` public SELECT policy for `anon`/`authenticated`; no anon/auth
  INSERT/UPDATE/DELETE policies; `payment-proofs` has no anon/auth policies at all.
- Service-role client performs uploads, deletes, and `createSignedUrl(path, 600)`.

Public QR URL: `paymentQrImageUrl` from Supabase public storage URL with cache-buster
`?v=<paymentQrUpdatedAt epoch ms>` computed by server; null if no QR uploaded (QR checkout disabled).

## 5. Make Webhook (`MAKE_WEBHOOK_URL`)

- Trigger: server-side inside `POST /api/orders` **after** the order transaction commits (and after
  proof upload for QR orders) — i.e., on every successful order/proof submission.
- Env: `MAKE_WEBHOOK_URL` (server-only, never exposed to browser or logged in full). Empty/unset in
  development → skip, log structured event `make_webhook_skipped`.
- Request: `POST` to `MAKE_WEBHOOK_URL` with `Content-Type: application/json`, timeout 3,000 ms via
  `AbortController`; no retries in-request (Make handles idempotency by `order.id`/`orderNumber`).
- Failure handling: any non-2xx, network error, timeout, or exception is caught and logged as
  `make_webhook_failed` (with order id/number, status/error category — never full URL or secrets).
  The order MUST remain committed and the HTTP response MUST remain `201` with the normal body.
- Payload JSON:

```json
{
  "event": "order.created",
  "sentAt": "2026-12-22T15:04:05.000Z",
  "orderNumber": "N-20261222-001",
  "orderId": "uuid",
  "customerName": "Ana Quispe",
  "customerPhone": "+59171234567",
  "fulfillmentType": "DELIVERY",
  "paymentMethod": "QR",
  "paymentStatus": "PAYMENT_SUBMITTED",
  "totalBs": 33,
  "totalCents": 3300,
  "itemsSummary": "1 × Latte (Grande, Leche de avena)",
  "adminUrl": "https://nuna-coffee.vercel.app/admin/orders/uuid",
  "order": {
    "id": "uuid",
    "orderId": "uuid",
    "orderNumber": "N-20261222-001",
    "createdAt": "2026-12-22T15:04:04.000Z",
    "status": "RECEIVED",
    "paymentMethod": "QR",
    "paymentStatus": "PAYMENT_SUBMITTED",
    "fulfillmentType": "DELIVERY",
    "pickupTime": null,
    "deliveryReference": "Av. Universitaria #123, portón azul",
    "notes": "Sin azúcar",
    "customerName": "Ana Quispe",
    "customerPhone": "+59171234567",
    "subtotalCents": 3300,
    "totalCents": 3300,
    "currency": "BOB",
    "items": [
      {
        "productName": "Latte",
        "quantity": 1,
        "unitPriceCents": 3300,
        "lineTotalCents": 3300,
        "notes": null,
        "options": [
          { "optionName": "Grande", "priceDeltaCents": 500 },
          { "optionName": "Leche de avena", "priceDeltaCents": 400 }
        ]
      }
    ],
    "trackingUrl": "https://nuna.example/order/<trackingToken>",
    "whatsappUrl": "https://wa.me/59171234567?text=...",
    "totalBs": 33,
    "itemsSummary": "1 × Latte (Grande, Leche de avena)",
    "adminUrl": "https://nuna-coffee.vercel.app/admin/orders/uuid",
    "hasPaymentProof": true,
    "paymentProofUrl": "https://<project>.supabase.co/storage/v1/object/sign/payment-proofs/orders/... (TTL 24h) or null"
  }
}
```

- Top-level fields `orderNumber`, `orderId`, `customerName`, `customerPhone`,
  `fulfillmentType`, `paymentMethod`, `paymentStatus`, `totalBs`, `totalCents`,
  `itemsSummary`, and `adminUrl` are included for Make automation convenience, and the same
  fields (plus the full snapshots) are mirrored inside `order`.
- `adminUrl` is `${NEXT_PUBLIC_SITE_URL || 'https://nuna-coffee.vercel.app'}/admin/orders/${orderId}`.
- The `fetch` call is awaited inside the order route before responding (Vercel serverless cannot
  cut it short); errors are caught and emitted with `console.error` for Vercel Logs.

- `paymentProofUrl`: server-generated signed URL for the private proof with expiry ≤ 24 hours (only
  when QR proof exists; otherwise `null`). Never logged in full.
- `paymentStatus` values in payload use the same enum (`UNPAID`, `PAYMENT_SUBMITTED`, `PAID`).
- Make automation is external/out of repo; this contract defines only what Nuna Coffee sends.

## 6. WhatsApp Handoff Button

- Store WhatsApp number source: `StoreSettings.whatsappNumber` (admin-editable; normalized
  `^\+591\d{7,8}$`). `wa.me` recipient digits = number without `+` (e.g., `59171234567`).
- Built server-side in `OrderCreatedResponse.whatsappUrl` and reusable by UI after confirmation:
  `https://wa.me/{digits}?text={encodeURIComponent(message)}`.
- Message template (es-BO, safe plain text; customer fields stay within their input bounds):

```text
Hola Nuna Coffee, soy {customerName}. Acabo de realizar el pedido {orderNumber} por {Bs total}.
{PICKUP: "Lo recogeré a las {pickupTime}." | DELIVERY: "Delivery a: {deliveryReference}."}
Pago: {CASH_ON_PICKUP: "Efectivo al recoger" | QR: "Pago por QR - comprobante enviado"} ({paymentStatusLabel}).
Seguimiento: {trackingUrl}
```

- For QR orders the confirmation button label is "Enviar comprobante por WhatsApp" (customer can
  also forward proof via WhatsApp if desired); for cash it is "Escribir por WhatsApp". The uploaded
  proof is already attached to the order in Storage; Make receives its signed URL.
- URL encoding: `encodeURIComponent` over the complete message so accents, emoji, `&`, `?`, `#`,
  newlines are safe; tracking URL is absolute when `NEXT_PUBLIC_SITE_URL` is set, otherwise built
  from request origin.

## 7. Environment Variables

| Variable | Scope | Required | Notes |
|----------|-------|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | Yes | Safe anon key (RLS denies table access) |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | Yes | Never exposed; used for DB writes, storage uploads, signed URLs |
| `MAKE_WEBHOOK_URL` | server-only | No (dev may be empty) | Empty → skip; failures never fail order |
| `NEXT_PUBLIC_SITE_URL` | client + server | Recommended | Base URL for tracking/webhook/WhatsApp links |
| `ADMIN_EMAILS` | server-only | No | Comma-separated allowlist; unset = any authenticated Supabase user |
| `LOG_LEVEL` | server-only | No | `info` default; `silent`/`warn` in tests |
| `SEED_WHATSAPP_NUMBER` | server-only (seed script) | Local/E2E | Valid `+591` + 7–8 digits for seeded settings |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | server-only (seed script/E2E) | Local/E2E | Local Supabase Auth admin creation only; never production defaults |


### Tracking page dynamic WhatsApp message

The tracking page always shows "Contactar por WhatsApp" using
`storeWhatsappNumber` (digits only) and `encodeURIComponent` over a message that replaces any
customer-chosen time with pending store confirmation:

- PICKUP:
  `Hola Nuna Coffee, soy {customerName}. Acabo de realizar el pedido {orderNumber} por Bs {totalBs}. Pasaré a recogerlo al local (hora por confirmar por el local). Pago: {paymentMethodLabel} ({paymentStatusLabel}). Seguimiento: {trackingUrl}`
- DELIVERY:
  `Hola Nuna Coffee, soy {customerName}. Acabo de realizar el pedido {orderNumber} por Bs {totalBs}. Lo pedí a domicilio (hora de entrega por confirmar por el local). Pago: {paymentMethodLabel} ({paymentStatusLabel}). Seguimiento: {trackingUrl}`

Note shown with the button: "Usa este botón solo si tienes alguna consulta o inconveniente; todo el
estado de tu pedido se actualiza aquí en vivo."

All generic store WhatsApp links (Hero, Footer, Nosotros, store banner) must prefill
`encodeURIComponent("Hola Nuna Coffee, tengo una consulta sobre el menú o los pedidos.")`.
