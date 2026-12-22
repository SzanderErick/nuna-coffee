# Module Spec M4 — Admin Order Board

**Module**: M4 · **User Story**: US4 (Priority P2) · **Umbrella spec**: [`../spec.md`](../spec.md)

## Purpose

Give Nuna Coffee's admin a reliable, live view of incoming orders and the controls to move each
order through fulfillment, inspect QR payment proofs privately, verify payments, and keep an audit
trail of every status change.

## Admin Authentication

Shared foundation used by M4 and M5:

- **Admin only** via Supabase Auth (email/password): `POST /api/admin/auth/login` calls
  `supabase.auth.signInWithPassword`, establishing session cookies managed by `@supabase/ssr`;
  `POST /api/admin/auth/logout` clears the session; `GET /api/admin/auth/me` returns `{ id, email }`.
- Public sign-ups MUST be disabled in Supabase Auth; admin users are provisioned manually (Supabase
  dashboard or admin API). Optionally, when `ADMIN_EMAILS` is set, authenticated users whose email
  is not in the comma-separated allowlist receive `403 FORBIDDEN`.
- Every `/api/admin/*` handler verifies the Supabase session server-side via
  `supabase.auth.getUser()` (never trusts client-provided ids); unauthenticated/invalid session →
  `401 UNAUTHENTICATED`; non-allowlisted → `403 FORBIDDEN`. Protected admin pages redirect to
  `/admin/login` preserving the intended path.
- The browser never receives `SUPABASE_SERVICE_ROLE_KEY`; admin RLS-protected queries use the
  server Supabase client bound to the session cookies; storage signed URLs and privileged writes use
  the server-only service-role client.
- There are NO customer accounts/passwords in the MVP; customers never authenticate.

## User Scenarios & Testing

### Story M4 — Admin manage incoming orders and verify QR payments (P2)

An admin signs in and lands on `/admin/orders`. Active orders are listed oldest-first, with newest
"Recibido" orders distinguishable. Each card shows order number, elapsed time, customer name and
WhatsApp phone, pickup time or delivery reference, items/options/notes, status, payment
method/status, and a "Ver comprobante" action for QR orders. Admins advance orders with one action
per allowed transition, cancel only with a reason, mark payment paid/unpaid, open order history, and
the board refreshes automatically.

**Independent Test**: Sign in with a seeded/provisioned Supabase Auth admin; place orders (cash and
QR with proof); verify appearance within 10 s; open proof via signed URL; advance through
`PREPARING → READY → COMPLETED`; verify invalid transitions `409`; cancel with reason and verify
tracking; toggle payment; verify unauthenticated 401/redirect and session expiry.

**Acceptance Scenarios**:

1. **Given** an unauthenticated browser, **When** it opens `/admin/orders` or any `/api/admin/*`
   endpoint (except login), **Then** the UI redirects to `/admin/login` and the API returns `401
   UNAUTHENTICATED` with no order/customer/proof data.
2. **Given** valid Supabase Auth admin credentials, **When** signed in, **Then** `/admin/orders`
   loads; sign out clears session and redirects to login; wrong credentials return generic `401
   INVALID_CREDENTIALS` without revealing whether the email exists; login attempts are rate-limited.
3. **Given** a signed-in admin, **When** a new order is placed, **Then** it appears on the board
   within 10 seconds showing order number, elapsed time, customer name and WhatsApp phone,
   fulfillment type + pickup time/delivery reference, order notes, items/options/item notes, status,
   payment method/status, and QR proof indicator ("Ver comprobante").
4. **Given** a QR order with proof, **When** admin opens "Ver comprobante", **Then** the detail view
   displays the image through a short-lived signed URL (TTL ≤ 10 minutes) and never exposes a public
   proof URL.
5. **Given** an order is `RECEIVED`/`PREPARING`/`READY`, **When** admin chooses the next action
   ("Iniciar preparación", "Marcar listo", "Completar"), **Then** the API transitions atomically,
   inserts an `OrderStatusEvent` with `fromStatus`/`toStatus`/`changedByAuthUserId`/
   `changedByEmail`/`createdAt`, updates `statusUpdatedAt`, and the card updates immediately.
6. **Given** an order is `RECEIVED`, `PREPARING`, or `READY`, **When** admin cancels with a trimmed
   reason 1–200 chars, **Then** status `CANCELLED`, audit event with reason/actor, leaves active
   queue, appears in today's history; cancellation without reason → `422`.
7. **Given** order is `COMPLETED`/`CANCELLED` or transition is duplicate/skip, **When** submitted,
   **Then** `409 INVALID_TRANSITION` with `details.currentStatus`, state unchanged; UI shows conflict
   notice and refreshes.
8. **Given** two admin devices act on the same order concurrently, **When** the second submits a
   now-invalid transition, **Then** only the first succeeds and the second receives `409`.
9. **Given** a non-cancelled order, **When** admin marks payment `PAID` or `UNPAID`, **Then**
   `paymentStatus` updates without changing order status and is logged; on cancelled order →
   `409 ORDER_CANCELLED`.
10. **Given** the board is idle, **When** poll interval elapses, **Then** active/history data refresh
    in background without losing scroll position, open dialogs, or filter state; failed poll shows
    non-blocking connection notice with retry while keeping last data.
11. **Given** admin opens order detail, **Then** they see full order data, payment method/status,
    proof link if any, ordered status events with admin email or "Sistema" and `America/La_Paz`
    timestamps, and allowed actions for current status.

### Edge Cases

- Supabase session expires or is revoked mid-shift → next request `401`, UI redirects to login; no
  stale interactive data.
- Admin opens board at 23:59 and midnight passes → "today" history follows business date in
  `America/La_Paz`; active queue is not date-filtered.
- Order has both item notes and order notes → displayed distinctly, safely escaped.
- QR order proof signed URL expired → reopening order detail requests a fresh signed URL; direct
  expired link fails closed.
- Active queue large → status filter tabs (`Todos`, `Recibidos`, `En preparación`, `Listos`) with
  counts; history pagination/load-more.
- Poll refresh while cancel dialog open → dialog stays open for same order id; if order changed,
  submission shows conflict.
- Admin user deactivated/deleted in Supabase Auth → existing session rejected on next request
  (`getUser()` fails).
- Unauthenticated/expired upload or admin call → `401` JSON envelope (not HTML login page) for API.
- Customer with tracking link cannot access `/api/admin/*` or proof files.

## Requirements

### Functional Requirements

- **FR-M4-01**: Admin authentication MUST use Supabase Auth (`@supabase/ssr`) with login/logout/me
  endpoints, generic invalid-credential errors, server-side session verification on every protected
  handler, admin-only UI route guards, optional `ADMIN_EMAILS` allowlist (`403`), no customer
  accounts, and disabled public sign-ups documented/configured.
- **FR-M4-02**: `GET /api/admin/orders` MUST return active orders (`RECEIVED`, `PREPARING`, `READY`)
  sorted oldest-first by `Order.createdAt` then `Order.orderNumber` including all board fields and
  `hasPaymentProof`; `view=history` returns `COMPLETED`/`CANCELLED` for the business date in
  `America/La_Paz` (default today) newest-first by `statusUpdatedAt` then `orderNumber`; supports
  `status` filter, `limit` 1–100, `offset` ≥ 0, and returns `businessDate`.
- **FR-M4-03**: `GET /api/admin/orders/{orderId}` MUST return full order detail including status
  events with `changedByAuthUserId`/`changedByEmail` and, for orders with `paymentProofPath`, a
  server-generated signed URL (`paymentProofUrl`, TTL ≤ 600 s); unknown id → `404 ORDER_NOT_FOUND`.
- **FR-M4-04**: Board UI MUST show all card fields, status filter tabs with counts, today's history
  section with pagination, elapsed-time refresh ≥ every 30 s, and a proof action for QR orders; must
  be usable from 360 px and accessible (dialogs, focus, live-region announcements).
- **FR-M4-05**: Board MUST poll active orders/history at ≤ 10 s (target 5 s while visible), refetch
  on focus/visibility, preserve filter/scroll/open-dialog state, and show non-blocking connection/
  retry notice on poll failure while retaining last data.
- **FR-M4-06**: Status updates MUST enforce state machine: allowed `RECEIVED → PREPARING`,
  `PREPARING → READY`, `READY → COMPLETED`, and `{RECEIVED, PREPARING, READY} → CANCELLED` with
  mandatory trimmed `reason` 1–200 chars; all other targets → `409 INVALID_TRANSITION` with
  `details.currentStatus`; non-cancel with non-null reason or cancel without reason → `422
  VALIDATION_ERROR`.
- **FR-M4-07**: Every successful transition MUST atomically update `Order.status`,
  `Order.statusUpdatedAt`, `Order.updatedAt` and insert `OrderStatusEvent` (`fromStatus`, `toStatus`,
  `reason`, `changedByAuthUserId`, `changedByEmail`, `createdAt`); concurrent conflicting transitions
  result in exactly one success and one `409`.
- **FR-M4-08**: `PATCH /api/admin/orders/{orderId}/payment` MUST accept `PAID` or `UNPAID` for
  non-cancelled orders, update `Order.paymentStatus`/`updatedAt` without altering status or status
  events, be idempotent for same value, and return `409 ORDER_CANCELLED` on cancelled orders.
- **FR-M4-09**: Proof access MUST be admin-only via signed URLs (TTL ≤ 600 s) generated with the
  service-role client; public endpoints MUST NOT expose proof path or URL.
- **FR-M4-10**: All admin order handlers MUST return `401 UNAUTHENTICATED` without a valid session,
  `404 ORDER_NOT_FOUND` for unknown/throwing order ids, `403 FORBIDDEN` for allowlist failures, and
  log status/payment changes with request id and order id (no tokens/secrets/signed URLs).
- **FR-M4-11**: Admin board UI MUST present es-BO labels/actions ("Iniciar preparación", "Marcar
  listo", "Completar", "Cancelar pedido", "Marcar como pagado"/"Marcar como no pagado", "Ver
  comprobante"), confirmation dialog with required reason, conflict refresh messaging, and
  `America/La_Paz` timestamps.

### Key Data (see `data-model.md` & `contracts/integrations.md`)

`store_settings` (public settings + delivery warnings), `orders`, `order_items`, `order_item_options`,
`order_status_events`, Supabase Auth admin user, storage bucket `payment-proofs`.

## Success Criteria

- **SC-M4-01**: New orders appear on a polling board within 10 seconds in ≥ 95% of automated timing
  checks (target 5-second interval).
- **SC-M4-02**: 100% of unauthenticated/unauthorized requests and disallowed transitions are rejected
  in contract/API tests.
- **SC-M4-03**: Two concurrent transition requests on one order yield one success and one `409`.
- **SC-M4-04**: Board preserves filter, scroll, and open-dialog state across five consecutive
  background polling refreshes in component tests.
- **SC-M4-05**: 100% of proof URLs in admin responses have expiry ≤ 600 s and public responses never
  contain proof fields.

## Assumptions

- Admin accounts are provisioned manually in Supabase Auth; self-service registration, password
  reset UI, and multi-role/permission levels are out of scope (all admins have full access).
- Admin devices are modern evergreen browsers on tablets/laptops; visual new-order highlighting is
  sufficient (no audible alerts, no WebSocket/SSE).
- Payment verification is manual; marking `PAID`/`UNPAID` records admin decision only.
