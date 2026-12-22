# Contract — Order Lifecycle, Pricing, Payments, and Error Semantics

**Feature**: `001-nuna-coffee-mvp` · **Companions**: [`openapi.yaml`](./openapi.yaml) · [`integrations.md`](./integrations.md) · **Canonical data**: [`../data-model.md`](../data-model.md)

This document is the canonical behavioral contract for order creation, delivery/gating rules,
payments, status transitions, and pricing. Any conflict between UI behavior and this file is
resolved in favor of this contract and `openapi.yaml`.

## 1. Order Status State Machine

```mermaid
stateDiagram-v2
    [*] --> RECEIVED: POST /api/orders (system, event recorded)
    RECEIVED --> PREPARING: PATCH status (admin)
    PREPARING --> READY: PATCH status (admin)
    READY --> COMPLETED: PATCH status (admin)
    RECEIVED --> CANCELLED: reason required 1–200 chars (admin)
    PREPARING --> CANCELLED: reason required 1–200 chars (admin)
    READY --> CANCELLED: reason required 1–200 chars (admin)
    COMPLETED --> [*]
    CANCELLED --> [*]
```

### Transition Table

| From | Allowed target | Endpoint | Requirement |
|------|----------------|----------|-------------|
| `RECEIVED` | `PREPARING` | `PATCH /api/admin/orders/{orderId}/status` | `reason` omitted/null |
| `PREPARING` | `READY` | `PATCH /api/admin/orders/{orderId}/status` | `reason` omitted/null |
| `READY` | `COMPLETED` | `PATCH /api/admin/orders/{orderId}/status` | `reason` omitted/null |
| `RECEIVED`, `PREPARING`, `READY` | `CANCELLED` | `PATCH /api/admin/orders/{orderId}/status` | `reason` trimmed 1–200 chars required |
| `COMPLETED` | none | — | `409 INVALID_TRANSITION` |
| `CANCELLED` | none | — | `409 INVALID_TRANSITION` |

Rules:

- `POST /api/orders` always creates `status = RECEIVED` and an initial `OrderStatusEvent`
  `{ fromStatus: null, toStatus: "RECEIVED", reason: null, changedByAuthUserId: null, changedByEmail: null }`.
- Duplicate target (e.g., `RECEIVED → RECEIVED`), skip transitions (`RECEIVED → READY`), and
  transitions from terminal states are `409 INVALID_TRANSITION` with `details.currentStatus`.
- Cancellation without reason, whitespace-only reason, or > 200 chars is `422 VALIDATION_ERROR`
  with `fieldErrors.reason`; a non-null `reason` on non-cancellation transitions is `422`.
- Unknown `orderId` → `404 ORDER_NOT_FOUND` (auth checked first). Unauthenticated → `401
  UNAUTHENTICATED`; non-allowlisted email → `403 FORBIDDEN`.
- Every successful transition atomically updates `orders.status`, `orders.statusUpdatedAt`,
  `orders.updatedAt` and inserts `order_status_events` with acting `changedByAuthUserId` and
  `changedByEmail` snapshot. Concurrency: conditional transition update in a transaction — two
  racing requests yield exactly one success and one `409 INVALID_TRANSITION` carrying the committed
  `currentStatus`.

## 2. Payment Status Rules

| Payment method | Initial `paymentStatus` | Allowed admin actions |
|----------------|-------------------------|-----------------------|
| `CASH_ON_PICKUP` | `UNPAID` | `PATCH /api/admin/orders/{orderId}/payment` with `PAID` or `UNPAID` |
| `QR` (with proof) | `PAYMENT_SUBMITTED` | `PATCH .../payment` with `PAID` or `UNPAID` |

- `PATCH .../payment` body: `{ "paymentStatus": "PAID" | "UNPAID" }`.
- Allowed on non-cancelled orders (`RECEIVED`, `PREPARING`, `READY`, `COMPLETED`); setting the
  current value is an idempotent `200`.
- On `CANCELLED` → `409 ORDER_CANCELLED`.
- Payment changes never modify `status`, `statusUpdatedAt`, or insert `OrderStatusEvent` rows.
- Payment proof files are never returned by public endpoints; admin order detail returns a signed
  URL (`paymentProofUrl`) valid ≤ 600 seconds or `null`.

## 3. Order Creation (`POST /api/orders`)

**Request**: `multipart/form-data` with:
- `payload` — required text part, JSON-encoded `OrderCreatePayload` (schema in `openapi.yaml`):
  `items[]` (1–20 entries: `productId`, `quantity` 1–20, `optionIds[]` unique, `notes` ≤ 200,
  optional `expectedUnitPriceCents`), `customerName`, `customerPhone`, `fulfillmentType`
  (`PICKUP`|`DELIVERY`), `pickupTime`, `deliveryReference`, `notes` (≤ 300), `paymentMethod`
  (`CASH_ON_PICKUP`|`QR`), optional `expectedTotalCents`.
- `paymentProof` — optional binary image part; required iff `paymentMethod = QR`; forbidden for
  `CASH_ON_PICKUP`.

**Processing order (server-side):**

1. Parse `payload` JSON (malformed → `400 BAD_REQUEST`; schema violations → `422 VALIDATION_ERROR`
   with `fieldErrors`). Validate cart limits (≤ 20 lines, quantity 1–20).
2. Store gating: compute `isOpenNow` from current `America/La_Paz` time (`09:00 ≤ t < 12:00` or
   `16:00 ≤ t < 21:00`). If `StoreSettings.acceptingOrders = false` OR `isOpenNow = false` →
   `409 STORE_CLOSED`.
3. Fulfillment gating: if `fulfillmentType = DELIVERY` and `StoreSettings.deliveryEnabled = false`
   → `409 DELIVERY_UNAVAILABLE`. Enforce `pickupTime` required/non-null iff `PICKUP` (trimmed
   1–40), `deliveryReference` required/non-null iff `DELIVERY` (trimmed 1–200).
4. Payment gating:
   - `QR`: if `StoreSettings.paymentQrImagePath` is null → `409 QR_NOT_CONFIGURED`; missing
     `paymentProof` → `422 PROOF_REQUIRED`; validate MIME in `image/jpeg|image/png|image/webp`,
     non-empty, size ≤ 5,242,880 bytes → else `422 PROOF_INVALID`.
   - `CASH_ON_PICKUP`: if `paymentProof` present → `422 PROOF_UNEXPECTED`.
5. Normalize `customerPhone` (strip spaces/hyphens/optional `+`; strip leading `591`; national
   digits 7–8; store `+591` + digits) — invalid → `422`.
6. Load each product + active option groups/options. Missing/inactive/archived/unavailable product
   → `409 ITEM_UNAVAILABLE` with `details { index, productId }`. Option missing/inactive/
   unavailable/not belonging → `409 OPTION_UNAVAILABLE` or `INVALID_SELECTION` with details.
   Enforce required/min/max/SINGLE selection rules (defaults only applied when group omitted and a
   default exists) → `409 INVALID_SELECTION` with details. More than 20 distinct lines → `409
   CART_LIMIT_EXCEEDED`.
7. Compute server-side: `unitPriceCents = Product.basePriceCents + Σ Option.priceDeltaCents`;
   `lineTotalCents = unitPriceCents × quantity`; `subtotalCents = totalCents = Σ lineTotalCents`;
   `currency = "BOB"`. If client supplied `expectedUnitPriceCents`/`expectedTotalCents` mismatches
   → `409 PRICE_CHANGED` with `details { expectedTotalCents, currentTotalCents, items:[{index,
   expectedUnitPriceCents, currentUnitPriceCents}] }`.
8. Generate `orderId` (UUID) and `trackingToken` (24 random bytes base64url = 32 chars). If QR:
   upload `paymentProof` to Supabase Storage bucket `payment-proofs` at
   `orders/{orderId}/{proofUuid}.{ext}` using server service-role client; Storage failure → `500
   UPLOAD_FAILED` (no DB rows). (The upload may occur before or after DB validation; any failure
   after upload must delete the object best-effort.)
9. Atomic DB transaction (Supabase RPC/SQL function `create_order`): allocate business date
   `YYYYMMDD` in `America/La_Paz`; upsert/increment `order_counters.lastNumber` for that `dateKey`
   (new date starts at 1) → `orderNumber = "N-" + dateKey + "-" + padStart(n, 3, "0")` (expands to
   4+ digits after 999); insert `orders` (`status=RECEIVED`, `paymentMethod`, `paymentStatus`
   (`UNPAID` for cash / `PAYMENT_SUBMITTED` for QR), proof metadata, totals, timestamps), snapshot
   `order_items` and `order_item_options`, insert initial `order_status_events`. Any failure rolls
   back all DB changes and deletes the uploaded proof best-effort.
10. After commit, invoke Make webhook per [`integrations.md`](./integrations.md) §Make Webhook
    (optional/skip if unset; 3 s timeout; errors logged and swallowed). Never fail/rollback/alter
    the `201` response.
11. Return `201 OrderCreatedResponse` = `OrderPublic` + `trackingToken` + `trackingUrl
    ("/order/" + token)` + `whatsappUrl` (per [`integrations.md`](./integrations.md) §WhatsApp).

Notes:

- Client-supplied prices/totals are never persisted; only compared for staleness detection.
- Duplicate submissions create separate orders (no idempotency keys in MVP); UI disables submit
  while pending.
- If QR image is replaced between page render and submission, validation only checks that a QR is
  configured (`paymentQrImagePath` non-null).

## 4. Error Envelope and Codes

All non-2xx responses return:

```json
{
  "error": {
    "code": "STORE_CLOSED",
    "message": "La tienda no está recibiendo pedidos en este momento.",
    "fieldErrors": { "customerPhone": ["Ingresa un número boliviano válido."] },
    "details": { "currentStatus": "PREPARING" }
  }
}
```

`fieldErrors` present for validation errors (`422`); `details` present for business conflicts where
useful. `message` is Spanish (`es-BO`), user-safe, never contains stack traces, SQL, secrets,
Supabase tokens, webhook URL, or other users' personal data.

| HTTP | Code | When |
|------|------|------|
| 400 | `BAD_REQUEST` | Malformed JSON/multipart payload |
| 401 | `UNAUTHENTICATED` | Missing/invalid/expired Supabase admin session |
| 401 | `INVALID_CREDENTIALS` | Admin login wrong email/password (generic) |
| 403 | `FORBIDDEN` | Authenticated admin not in `ADMIN_EMAILS` allowlist (when configured) |
| 404 | `PRODUCT_NOT_FOUND` | Public product slug unknown/not publicly visible, or admin product id unknown |
| 404 | `ORDER_NOT_FOUND` | Tracking token invalid/unknown (public) or admin order id unknown |
| 404 | `CATEGORY_NOT_FOUND` / `OPTION_GROUP_NOT_FOUND` / `OPTION_NOT_FOUND` | Admin mutation unknown id |
| 404 | `NOT_FOUND` | Unknown route |
| 409 | `STORE_CLOSED` | Order creation while `acceptingOrders = false` OR outside business hours `America/La_Paz` |
| 409 | `DELIVERY_UNAVAILABLE` | `DELIVERY` requested while `StoreSettings.deliveryEnabled = false` |
| 409 | `QR_NOT_CONFIGURED` | `QR` payment requested while no QR image is configured |
| 409 | `ITEM_UNAVAILABLE` | Product missing/archived/inactive/unavailable at order creation |
| 409 | `OPTION_UNAVAILABLE` | Selected option missing/archived/inactive/unavailable |
| 409 | `INVALID_SELECTION` | Required/min/max/SINGLE rules violated |
| 409 | `CART_LIMIT_EXCEEDED` | More than 20 distinct lines |
| 409 | `PRICE_CHANGED` | Client expected price/total differs from current server calculation |
| 409 | `INVALID_TRANSITION` | Disallowed/duplicate/skip order status transition |
| 409 | `ORDER_CANCELLED` | Payment change attempted on cancelled order |
| 409 | `ORDER_NOT_DELETABLE` | History delete attempted for an active order, or a `COMPLETED` order that is not `PAID` |
| 409 | `SLUG_CONFLICT` | Category/product slug already exists |
| 409 | `CATEGORY_HAS_PRODUCTS` | Category cannot be deleted because it still has associated products |
| 422 | `VALIDATION_ERROR` | Zod/schema/field validation failure (`fieldErrors`) |
| 422 | `INVALID_SELECTION_RULES` | Option group invariant violated (admin) |
| 422 | `INVALID_DEFAULT_OPTION` | `isDefault = true` in a `MULTI` group |
| 422 | `DEFAULT_OPTION_CONFLICT` | More than one default option in a `SINGLE` group |
| 422 | `INVALID_IMAGE_URL` | `imageUrl` not absolute http(s) URL |
| 422 | `PROOF_REQUIRED` | QR order missing `paymentProof` |
| 422 | `PROOF_INVALID` | Proof/QR file empty, wrong MIME, > 5 MB, or unreadable |
| 422 | `PROOF_UNEXPECTED` | Proof file supplied for cash order |
| 429 | `TOO_MANY_REQUESTS` | Rate limit exceeded (`Retry-After` when available) |
| 500 | `UPLOAD_FAILED` | Supabase Storage upload failed (no order created / previous QR intact) |
| 500 | `INTERNAL_ERROR` | Unexpected server error (generic message; details logged with request id) |

## 5. Freshness and Visibility Targets

| Surface | Mechanism | Target |
|---------|-----------|--------|
| Customer tracking | Poll `GET /api/orders/{trackingToken}` every 5 s while status ∈ {RECEIVED, PREPARING, READY}; stop on COMPLETED/CANCELLED; refetch on focus; manual refresh | Reflect changes ≤ 10 s |
| Admin order board | Poll `GET /api/admin/orders?view=active` and `view=history` every 5 s while tab visible; refetch on focus; manual refresh | New orders/status/payment changes ≤ 10 s |
| Public menu/store status | Refetch on mount/focus and every 30 s while visible; server-computed `isOpenNow` refreshed each request | Availability/price/hours/delivery/QR/WhatsApp changes visible on next refetch (≤ 30 s) and authoritative at checkout |
| Admin delivery warning banner | Admin layout polls settings/warnings ≤ 60 s and on navigation/focus; settings mutation returns fresh warnings | Banner appears promptly after toggle/time boundary |
| Order creation validation | Reads current DB state & server clock at request time | Immediate / authoritative |

## 6. Role Matrix

| Capability | Public (guest) | Admin (Supabase Auth) |
|------------|----------------|-----------------------|
| Read public menu, store status, product detail, `/nosotros` | ✅ | ✅ |
| Create guest order (`POST /api/orders`), read tracking by token | ✅ | ✅ |
| `/admin/login` (Supabase Auth sign-in) | login only | ✅ |
| Admin auth `me`/`logout` | ❌ `401` | ✅ |
| Admin order board list/detail, proof signed URL, status transition, payment verification | ❌ `401` | ✅ |
| Admin menu list/create/edit/archive, availability toggles, settings read/update, QR upload | ❌ `401` | ✅ |

All authorization happens server-side; hiding UI controls is not a security boundary. There is no
customer registration/login of any kind.
