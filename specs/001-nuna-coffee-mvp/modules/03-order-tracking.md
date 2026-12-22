# Module Spec M3 — Customer Order Tracking

**Module**: M3 · **User Story**: US3 (Priority P2) · **Umbrella spec**: [`../spec.md`](../spec.md)

## Purpose

Let customers follow their order's progress and payment verification with a private link, without an
account, including pickup time or delivery reference and QR payment state, so they know when to
collect their order or expect delivery.

## User Scenarios & Testing

### Story M3 — Track order status (P2)

After checkout the customer lands on (or bookmarks) `/order/{trackingToken}`. The page shows order
number, current status in Spanish, an ordered status timeline with `America/La_Paz` timestamps,
payment method/status (`Pendiente de pago`, `Comprobante enviado`, `Pagado`), items/options/notes,
total in `Bs`, and fulfillment details (pickup time or delivery reference). While active it refetches
every 5 seconds (≤ 10 s target), stops on terminal status, supports manual refresh and focus
refetch, and retains the last known state on transient errors.

**Independent Test**: Create cash and QR orders via the API, open tracking, verify all fields and
privacy; advance/cancel status and payment via admin API (or fixture in US3-isolated E2E) and confirm
updates within 10 seconds; open invalid/malformed tokens → generic 404; simulate failed poll → last
state + retry notice; verify polling stops on terminal status; run axe/keyboard checks.

**Acceptance Scenarios**:

1. **Given** a valid order tracking token, **When** the page loads, **Then** it shows order number,
   status badge, status timeline with each event and `America/La_Paz` timestamp, item/option/note
   summary, subtotal/total `Bs`, fulfillment type and pickup time or delivery reference, payment
   method/status, and created time.
2. **Given** local device timezone differs from Bolivia, **When** timestamps render, **Then** they
   are formatted in `America/La_Paz` (UTC-4) regardless of device timezone.
3. **Given** an order in `RECEIVED`, **When** the admin advances it to `PREPARING`, **Then** the page
   updates within 10 seconds without full reload, adds a timeline entry, and announces the change
   via ARIA live region.
4. **Given** a QR order with proof (`PAYMENT_SUBMITTED`), **When** viewed, **Then** payment shows
   "Comprobante enviado"; after admin marks it `PAID`, the page shows "Pagado" within 10 seconds.
   For cash (`UNPAID`), shows "Pendiente de pago" → "Pagado" after admin verification.
5. **Given** an order in `PREPARING` is cancelled with reason "Sin leche de avena", **When** viewed,
   **Then** status shows "Cancelado", the reason and timestamp appear, and polling stops.
6. **Given** an order is `COMPLETED` or `CANCELLED`, **When** the page is open, **Then** polling
   stops and manual refresh remains available.
7. **Given** an unknown, malformed, or wrong-length token, **When** `/order/{token}` or
   `GET /api/orders/{token}` is called, **Then** the API returns `404 ORDER_NOT_FOUND` and the page
   shows "Pedido no encontrado" with a "Volver al menú" link and no order/customer/proof/admin data.
8. **Given** a polling request fails, **When** the error occurs, **Then** the last known order stays
   visible with an accessible connection notice and a "Reintentar" action; polling retries.
9. **Given** keyboard-only navigation at 360 px, **When** using the page, **Then** focus order is
   logical, copy-tracking-link has a selectable fallback, and axe reports zero critical/serious
   violations.

### Edge Cases

- Token containing invalid characters/wrong length/unknown → `404 ORDER_NOT_FOUND`, no timing or
  message difference that reveals order existence/number.
- New order timeline always includes the initial `null → RECEIVED` event.
- Multiple transitions between polls → next poll returns latest status plus full ordered timeline.
- Page open across midnight/business-day rollover → timestamps still render in `America/La_Paz`.
- Payment proof URL, customer phone, admin email/id, and webhook data MUST NOT be in the public
  tracking response. `OrderPublic` exposes only `customerName` and `storeWhatsappNumber` to build
  the prefilled WhatsApp contact button (plus the public status/payment/snapshot fields).
- Clipboard permission denied → tracking link remains selectable with visible fallback message.
- Page hidden/inactive tab → polling pauses/refetches on visibility/focus; still updates within 10 s
  when active.

## Requirements

### Functional Requirements

- **FR-M3-01**: `GET /api/orders/{trackingToken}` MUST return `OrderPublic` with only: `id`,
  `orderNumber`, `customerName`, `storeWhatsappNumber`, `status`, `paymentMethod`, `paymentStatus`, `fulfillmentType`, `pickupTime`,
  `deliveryReference`, `notes`, `currency`, `subtotalCents`, `totalCents`, `createdAt`, `updatedAt`,
  `statusUpdatedAt`, snapshotted items/options, and ordered public status events (`fromStatus`,
  `toStatus`, `reason`, `createdAt`). Customer phone, proof path/URL, admin actor identity, and
  webhook data MUST be excluded. The tracking page MUST show a visible "Contactar por WhatsApp"
  button using `storeWhatsappNumber` (digits only) with a prefilled message containing
  `customerName`, `orderNumber`, product summary, and total in Bs, plus the note "Usa este botón
  solo si tienes alguna consulta o inconveniente; todo el estado de tu pedido se actualiza aquí en vivo." Unknown/malformed tokens → `404 ORDER_NOT_FOUND` with no partial
  data.
- **FR-M3-02**: Tracking labels MUST be es-BO: status `RECEIVED` → "Recibido", `PREPARING` → "En
  preparación", `READY` → "Listo", `COMPLETED` → "Completado", `CANCELLED` → "Cancelado"; payment
  status `UNPAID` → "Pendiente de pago", `PAYMENT_SUBMITTED` → "Comprobante enviado", `PAID` →
  "Pagado"; payment method `CASH_ON_PICKUP` → "Efectivo al recoger", `QR` → "Pago por QR";
  fulfillment `PICKUP` → "Recojo en tienda", `DELIVERY` → "Delivery".
- **FR-M3-03**: Tracking page MUST render a chronological status timeline with localized
  `America/La_Paz` timestamps, highlight the current status, show cancellation reason when present,
  and announce status changes in an ARIA live region.
- **FR-M3-04**: While status is `RECEIVED`, `PREPARING`, or `READY`, the page MUST poll
  `GET /api/orders/{trackingToken}` at ≤ 10 s intervals (target 5 s) and on focus/visibility; polling
  MUST stop on `COMPLETED`/`CANCELLED`; manual refresh MUST always be available.
- **FR-M3-05**: Tracking page MUST show pickup time (for `PICKUP`) or delivery reference (for
  `DELIVERY`), items with options and item notes, quantities, line totals, total, payment
  method/status, and copy-tracking-link with clipboard fallback.
- **FR-M3-06**: Page MUST show loading skeleton on initial load; generic not-found state with "Volver
  al menú" on `404`; on transient errors retain last data with accessible notice/retry and continued
  polling.
- **FR-M3-07**: Tracking page MUST be mobile-first usable from 360 px, WCAG 2.1 AA (semantics, focus,
  contrast, live announcements), format money `Bs 0.00`, and use `America/La_Paz` timestamps.

### Key Data (see `data-model.md`)

Read-only public projection of `Order`, `OrderItem`, `OrderItemOption`, `OrderStatusEvent`.

## Success Criteria

- **SC-M3-01**: 95% of tracking pages reflect an admin status/payment change within 10 seconds in
  automated polling tests.
- **SC-M3-02**: 100% of invalid/malformed token requests return `404` in contract tests and the UI
  shows the generic not-found state with zero order/customer/proof/admin data.
- **SC-M3-03**: Polling stops after `COMPLETED`/`CANCELLED` in component tests (no further refetches
  while idle).
- **SC-M3-04**: Automated axe checks on tracking report zero critical/serious violations; page is
  fully readable/operable at 360 px and keyboard-only.

## Assumptions

- The tracking link is the customer's credential; anyone with the link can view that order's
  summary. Links are not indexed; confirmation page may reuse tracking components.
- Payment proof verification happens only in admin; tracking reflects status labels, not images.
- No push notifications (SMS/email/browser push) in MVP; polling provides freshness.
