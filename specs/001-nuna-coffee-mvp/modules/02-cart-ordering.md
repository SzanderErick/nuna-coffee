# Module Spec M2 — Cart & Order Placement

**Module**: M2 · **User Story**: US2 (Priority P1) · **Umbrella spec**: [`../spec.md`](../spec.md)

## Purpose

Turn a configured menu selection into a valid server-priced guest order for pickup or delivery,
paid by cash on pickup or QR transfer with proof upload, with a human-friendly order number, private
tracking link, server-side Make webhook trigger, and WhatsApp handoff button.

## User Scenarios & Testing

### Story M2 — Place a pickup or delivery order with cash or QR payment (P1)

A customer reviews the cart, enters full name, phone/WhatsApp, chooses pickup (with pickup time) or
delivery (only when admin enabled it, with delivery reference), optional notes, and payment method:
cash on pickup or QR. For QR they see the admin-managed QR image, the exact total in `Bs`, and a
"Ya pagué - Enviar comprobante" file upload (JPEG/PNG/WebP ≤ 5 MB). Submitting validates everything
server-side, uploads the proof privately, creates the order atomically, calls the Make webhook
without letting it fail the order, returns confirmation with a WhatsApp button (prefilled message to
the store's number) and tracking link, and clears the cart.

**Independent Test**: With seeded data, add configured items, reload to verify cart persistence;
place a pickup cash order; place a QR order with proof; assert server totals, snapshots, order
number/token, proof stored privately, webhook called/skipped, confirmation fields, WhatsApp URL, and
cart cleared. Then exercise closed/outside hours, delivery disabled, QR not configured, missing/
invalid proof, unexpected proof for cash, sold-out, price change, invalid selection, and limits —
each must create no order and preserve the cart.

**Acceptance Scenarios**:

1. **Given** a configured product, **When** added to cart, **Then** line identity = product +
   sorted option IDs + normalized item note; identical lines merge quantity up to 20; different
   options create separate lines; at most 20 distinct lines.
2. **Given** cart quantity 20, **When** trying to increase, **Then** stepper is disabled with a
   message; remove/clear update totals; totals show `Bs 0.00`.
3. **Given** cart persisted in `localStorage` (`nuna.cart.v1`), **When** the page reloads, **Then**
   cart restores; stale/unavailable items are flagged for resolution before checkout.
4. **Given** admin delivery OFF, **When** checkout renders, **Then** only `PICKUP` is offered; a
   direct `DELIVERY` submission returns `409 DELIVERY_UNAVAILABLE`, no order.
5. **Given** admin delivery ON, **When** delivery is selected, **Then** `deliveryReference` (1–200
   chars) is required and `pickupTime` is not; when pickup selected, `pickupTime` (1–40 chars) is
   required and `deliveryReference` is not; invalid combinations return `422 VALIDATION_ERROR`.
6. **Given** valid pickup + cash order, **When** submitted, **Then** server computes totals, creates
   order (`status=RECEIVED`, `paymentStatus=UNPAID`, `paymentMethod=CASH_ON_PICKUP`), returns
   `201` with order number `N-YYYYMMDD-NNN`, tracking token/link, `whatsappUrl`, snapshots, and
   confirmation displays all fields; cart cleared.
7. **Given** payment method QR, **When** checkout displays payment, **Then** it shows the current QR
   image, exact total in `Bs` (e.g., "Total a pagar: Bs 33.00"), and "Ya pagué - Enviar comprobante"
   file input; selecting QR without a QR image configured disables QR with a clear message.
8. **Given** QR order with a valid proof image, **When** submitted, **Then** server uploads the
   proof to private Supabase Storage `payment-proofs`, creates order with
   `paymentStatus=PAYMENT_SUBMITTED`, includes `hasPaymentProof`/proof metadata in the webhook
   payload, and confirmation shows payment status "Comprobante enviado".
9. **Given** QR order with missing/empty/wrong-type/>5 MB proof, **When** submitted, **Then**
   `422 PROOF_REQUIRED` or `422 PROOF_INVALID`, no order, no stored object, cart preserved.
10. **Given** cash order with an attached proof file, **When** submitted, **Then** `422
    PROOF_UNEXPECTED`, no order.
11. **Given** QR payment but admin has no QR image, **When** order submitted, **Then** `409
    QR_NOT_CONFIGURED`, no order.
12. **Given** store outside hours (e.g., 13:00 or 22:00 `America/La_Paz`) or `acceptingOrders=false`,
    **When** submitted, **Then** `409 STORE_CLOSED`, no order.
13. **Given** `MAKE_WEBHOOK_URL` empty, or webhook returning 500/timing out, **When** a valid order is
    submitted, **Then** order still persists and `201` is returned with no error; server logs
    skipped/failed webhook; on configured success, exactly one POST with contract payload occurs.
14. **Given** confirmation, **When** customer taps the WhatsApp button, **Then** it opens
    `https://wa.me/<storeDigits>?text=<encoded Spanish message>` prefilled with order number, total,
    fulfillment info, payment method, and tracking link; number comes from admin settings.

### Edge Cases

- Duplicate submission click → submit disabled while pending; retry may create a second order which
  admin can cancel (documented MVP limitation; no idempotency keys).
- Empty cart, quantity 0/non-integer/>20, >20 lines, unknown IDs, option not belonging to product,
  inactive option/product → `409`/`422`, no order.
- Required `SINGLE` with 0 or >1 options; `MULTI` outside min/max; default applied server-side only
  when group omitted and a default exists (clients SHOULD submit resolved optionIds).
- Name trimmed <2 or >60; phone normalization: strip spaces/hyphens/optional `+`; strip leading
  `591`; national digits must be 7–8; store `+591` + digits; invalid → field error.
- `PICKUP` with non-null `deliveryReference` or `DELIVERY` with non-null `pickupTime` → `422`.
- Notes >300; item notes >200; pickupTime >40; deliveryReference >200 → `422`, no order.
- Store closes between checkout render and submit, or midnight `America/La_Paz` rolls over →
  server check authoritative; order number uses business date at creation, counter resets to 1.
- Proof upload succeeds then DB insert fails → proof object deleted best-effort, no order/counter/
  event persisted.
- DB insert succeeds then webhook fails/timeout → order stays; `200`/`201` unaffected; log contains
  order number and failure category (no webhook URL/secret).
- Price changed/unavailable after adding to cart → `409 PRICE_CHANGED` (with current totals) /
  `ITEM_UNAVAILABLE` / `OPTION_UNAVAILABLE` / `INVALID_SELECTION`; cart preserved and menu refreshed.
- Tracking token collision (theoretical) → regenerate within transaction/retry.
- QR image replaced between checkout render and submit → server checks configured flag, not URL.
- Unicode/emoji in name/notes → stored safely, included URL-encoded in WhatsApp message and webhook.

## Requirements

### Functional Requirements

- **FR-M2-01**: Customers MUST add products only with valid available configurations; configured unit
  price is shown before adding.
- **FR-M2-02**: Cart MUST support quantity 1–20, line removal/clear, unit/line/total in `Bs`, max
  20 distinct lines, and line merging for identical product + sorted option IDs + normalized item
  note.
- **FR-M2-03**: Cart MUST persist in browser versioned storage, clear only after `201`, and flag
  stale/unavailable lines before checkout.
- **FR-M2-04**: Checkout MUST collect `customerName` (trimmed 2–60), `customerPhone` (Bolivian 7–8
  national digits normalized to `^\+591\d{7,8}$`), `fulfillmentType` (`PICKUP`|`DELIVERY`),
  `pickupTime` (trimmed 1–40, required iff `PICKUP`, else null), `deliveryReference` (trimmed 1–200,
  required iff `DELIVERY`, else null), `notes` (nullable ≤ 300), `paymentMethod`
  (`CASH_ON_PICKUP`|`QR`), per-item `notes` (nullable ≤ 200), with accessible inline validation.
- **FR-M2-05**: Checkout/API MUST enforce `deliveryEnabled`: when false UI offers pickup only and
  server rejects `DELIVERY` with `409 DELIVERY_UNAVAILABLE`.
- **FR-M2-06**: Server MUST reject order creation with `409 STORE_CLOSED` unless
  `StoreSettings.acceptingOrders = true` AND current `America/La_Paz` time is within
  `09:00–12:00` or `16:00–21:00` (`09:00 ≤ t < 12:00` or `16:00 ≤ t < 21:00`).
- **FR-M2-07**: Server MUST validate product/option existence, active/public/available state,
  selection rules, quantities, cart limit, and expected price agreement; compute
  `unit = Product.basePriceCents + Σ selected Option.priceDeltaCents`, `line = unit × quantity`,
  `subtotal = total = Σ lines`, `currency = "BOB"` in integer centavos from DB values; ignore
  client money for persistence.
- **FR-M2-08**: For `QR`: server MUST require `StoreSettings.paymentQrImagePath` configured else
  `409 QR_NOT_CONFIGURED`; require proof file part (`PROOF_REQUIRED` 422), validate MIME
  `image/jpeg|image/png|image/webp`, non-empty, size ≤ 5,242,880 bytes (`PROOF_INVALID` 422), upload
  to private bucket `payment-proofs` at `orders/{orderId}/{uuid}.{ext}`, and create order with
  `paymentStatus = PAYMENT_SUBMITTED`, storing `Order.paymentProofPath`,
  `Order.paymentProofMimeType`, `Order.paymentProofSizeBytes`, `Order.paymentProofUploadedAt`.
- **FR-M2-09**: For `CASH_ON_PICKUP`: server MUST reject any proof file (`PROOF_UNEXPECTED` 422) and
  create order with `paymentStatus = UNPAID` and null proof fields.
- **FR-M2-10**: Order creation MUST generate unique daily `Order.orderNumber`
  (`N-YYYYMMDD-NNN` by `America/La_Paz` business date via atomic `OrderCounter.dateKey`/
  `OrderCounter.lastNumber`) and unique 32-char base64url `Order.trackingToken` (24 random bytes),
  snapshot `OrderItem.productName`/`unitPriceCents`/`quantity`/`lineTotalCents`/`notes` and
  `OrderItemOption.optionName`/`priceDeltaCents`, persist `Order.status = RECEIVED` + initial
  `OrderStatusEvent` (`fromStatus` null, `toStatus` `RECEIVED`, `changedByAuthUserId` null), and roll
  back all DB writes and best-effort delete uploaded proof on failure.
- **FR-M2-11**: `POST /api/orders` MUST accept `multipart/form-data` with JSON `payload` part
  (`OrderCreatePayload`) and optional binary `paymentProof` part; response `201 OrderCreatedResponse`
  includes order snapshot, `trackingToken`, `trackingUrl = /order/{token}`, and `whatsappUrl`.
- **FR-M2-12**: After commit, server MUST call `MAKE_WEBHOOK_URL` (env, server-only) with the
  `order.created` JSON payload from `contracts/integrations.md` (including signed proof URL if
  any, TTL ≤ 24 h), timeout ≤ 3 s; skip when empty; log success/skip/failure; never fail/rollback
  the order or alter the `201` response due to webhook outcome.
- **FR-M2-13**: `OrderCreatedResponse.whatsappUrl` MUST be built from `StoreSettings.whatsappNumber`
  (digits) and a URL-encoded Spanish (`es-BO`) message containing customer name, order number,
  total `Bs`, fulfillment details, payment method/status, and tracking link:
  `https://wa.me/{digits}?text={encoded}`; confirmation MUST show the WhatsApp button and copyable
  tracking link (clipboard fallback).
- **FR-M2-14**: Failures MUST return stable codes in the error envelope: `STORE_CLOSED`,
  `DELIVERY_UNAVAILABLE`, `QR_NOT_CONFIGURED`, `ITEM_UNAVAILABLE`, `OPTION_UNAVAILABLE`,
  `INVALID_SELECTION`, `CART_LIMIT_EXCEEDED`, `PRICE_CHANGED` (409); `PROOF_REQUIRED`,
  `PROOF_INVALID`, `PROOF_UNEXPECTED`, `VALIDATION_ERROR` (422); `UPLOAD_FAILED` (500), with Spanish
  messages and structured details; client maps codes to actionable es-BO messages, disables submit
  while pending, preserves cart/form on errors, and clears cart only on `201`.

### Key Data (see `data-model.md` & `contracts/integrations.md`)

`Order`, `OrderItem`, `OrderItemOption`, `OrderStatusEvent`, `OrderCounter`, read access to
`Product`, `OptionGroup`, `Option`, `StoreSettings`; Supabase Storage buckets `payment-qr` (check
configured) and `payment-proofs`; Make webhook payload schema; WhatsApp URL format.

## Success Criteria

- **SC-M2-01**: 100% of tampered-price/total submissions persist server-computed totals (or reject);
  no client monetary value is stored.
- **SC-M2-02**: A first-time customer completes checkout (cash or QR) in under 3 minutes on a 360 px
  viewport in usability testing (≥ 90% with 5 participants).
- **SC-M2-03**: 50 concurrent valid order submissions within one business day yield 50 unique,
  gap-free order numbers and 50 distinct tracking tokens.
- **SC-M2-04**: 100% of error paths (`STORE_CLOSED`, `DELIVERY_UNAVAILABLE`, `QR_NOT_CONFIGURED`,
  `ITEM_UNAVAILABLE`, `OPTION_UNAVAILABLE`, `INVALID_SELECTION`, `PRICE_CHANGED`,
  `CART_LIMIT_EXCEEDED`, `PROOF_REQUIRED`, `PROOF_INVALID`, `PROOF_UNEXPECTED`, `UPLOAD_FAILED`)
  create zero orders and preserve cart in automated tests.
- **SC-M2-05**: Automated tests confirm `201` and persisted order when `MAKE_WEBHOOK_URL` is empty,
  returns non-2xx, or exceeds the timeout; and exactly one webhook call with valid payload when
  configured and successful.
- **SC-M2-06**: QR proofs stored under `payment-proofs` are never readable via public URL or public
  API; only admin signed URLs (TTL ≤ 10 min) return them.

## Assumptions

- Payment is verified manually by the admin from the uploaded proof; no payment gateway/API, refunds,
  coupons, or tips.
- No dine-in/table orders, scheduled slot capacity, delivery routing/fee/distance, or delivery
  tracking; pickup time and delivery reference are free-text validated by length.
- Cart lives only in the browser; no server cart. Guest checkout only.
- `NEXT_PUBLIC_SITE_URL` provides absolute links for tracking/webhook/WhatsApp; if absent in dev,
  links are relative or based on request origin.
- Rate limit for order creation is protective; correctness is enforced by server validation/atomic
  transactions.
