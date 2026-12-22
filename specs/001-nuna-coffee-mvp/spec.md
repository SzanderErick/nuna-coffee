# Feature Specification: Nuna Coffee MVP — Digital Menu, Orders & Admin

**Feature Branch**: `001-nuna-coffee-mvp`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Nuna Coffee MVP — a Next.js + Supabase web application for a single-branch specialty coffee shop in Potosí, Bolivia: customers browse the menu, place pickup or delivery orders (cash on pickup or QR with payment proof upload), track order status, and contact the shop via WhatsApp; admins sign in to manage orders, menu, store settings (WhatsApp number, delivery toggle with reminder, payment QR image), and content including a Nosotros / Perfil del Creador section."

**Module specs**: Detailed per-module requirements live in `modules/` (see Module Map below). This umbrella spec defines the end-to-end MVP, cross-cutting requirements, and release scope; module specs elaborate acceptance scenarios and edge cases without contradicting this document.

## Module Map

| Module | Spec | User Story | Priority | Owns |
|--------|------|------------|----------|------|
| M1 — Digital Menu & Storefront | [modules/01-menu-catalog.md](./modules/01-menu-catalog.md) | US1 | P1 | Categories, products, option groups/options, public menu & search, live store status/hours/address/WhatsApp, "Nosotros / Perfil del Creador" |
| M2 — Cart & Order Placement | [modules/02-cart-ordering.md](./modules/02-cart-ordering.md) | US2 | P1 | Guest cart, checkout fields, pickup/delivery rule, cash/QR payment with proof upload, server pricing & order creation, Make webhook, WhatsApp button, confirmation |
| M3 — Customer Order Tracking | [modules/03-order-tracking.md](./modules/03-order-tracking.md) | US3 | P2 | Private tracking link, status/payment timeline, polling refresh |
| M4 — Admin Order Board | [modules/04-staff-order-board.md](./modules/04-staff-order-board.md) | US4 | P2 | Supabase Auth admin sign-in, live order queue, proof review, status transitions, cancellation, payment verification |
| M5 — Store & Menu Administration | [modules/05-store-admin.md](./modules/05-store-admin.md) | US5 | P3 | Menu CRUD/archiving, availability, store settings, WhatsApp number, delivery toggle + reminder banner, QR image upload/replace, creator profile |

Module boundaries are defined in [modules/README.md](./modules/README.md). Shared admin authentication (Supabase Auth, Admin only) supports M4 and M5 and is delivered in the foundation phase; there are NO customer accounts or passwords.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the menu and learn about Nuna Coffee (Priority: P1)

A customer opens Nuna Coffee's web app on their phone, sees the live open/closed status based on the shop's hours (09:00–12:00 and 16:00–21:00 in Potosí, `America/La_Paz`), the address (Renato Prada 20, entre Eduardo Pérez y G. Pacheco), WhatsApp contact and delivery availability, browses categories, searches the menu, opens a product to choose options with live pricing, and visits the "Nosotros / Perfil del Creador" section to learn about the brand and its creator. Sold-out products and options are clearly marked "Agotado" and cannot be selected.

**Why this priority**: Without an accurate, mobile-friendly menu and clear store status, no order can be placed. This story alone delivers value as a digital menu and brand page.

**Independent Test**: Load the customer app with seeded menu/store data, verify live open/closed status at mocked times inside and outside business hours, search/filter, open a customizable product, verify price updates and sold-out states, and open `/nosotros` to verify the "Nosotros / Perfil del Creador" content — no ordering required.

**Acceptance Scenarios**:

1. **Given** active categories and products, **When** a customer opens `/`, **Then** active categories and products appear in display order with name, description, price in `Bs`, image/placeholder, and sold-out state; the header/banner shows store name, address, hours, live open/closed status, WhatsApp number, and delivery availability.
2. **Given** local Potosí time is 10:30, **When** the store status is computed, **Then** it is open; at 13:00 or 22:00 it is closed; at exactly 09:00 or 16:00 it is open and at 12:00 or 21:00 it is closed.
3. **Given** a product has a required `SINGLE` option group, **When** the customer opens it, **Then** a default is preselected if defined, the group is marked required, the customer cannot add it without satisfying the rule, and the displayed unit price includes selected option deltas.
4. **Given** a product or option is marked unavailable, **When** the customer views the menu, **Then** it shows "Agotado" and cannot be selected or added.
5. **Given** the customer searches `cafe`, **When** results render, **Then** "Café del Día" matches (accent-insensitive); a non-matching term shows a clear empty state with search clear action.
6. **Given** the customer navigates to `/nosotros`, **When** the page loads, **Then** the brand story, location/address, hours, and a "Perfil del Creador" section with the creator's name and bio from admin settings are displayed.
7. **Given** the store is outside hours or not accepting orders, **When** the customer opens the menu, **Then** a clear closed banner is shown while the menu remains browseable.

---

### User Story 2 - Place a pickup or delivery order with cash or QR payment (Priority: P1)

A customer adds configured drinks and food to a cart, opens checkout, enters their full name, phone/WhatsApp, chooses pickup (with a pickup time) or delivery (only when delivery is enabled by the admin, with a delivery reference), adds optional notes, selects cash on pickup or QR payment, and submits. For QR payments they see the shop's payment QR image and the exact total in BOB and must attach a proof image via "Ya pagué - Enviar comprobante". The server validates hours, delivery availability, menu availability, pricing, and proof; creates the order; triggers the Make webhook server-side (never failing the order if unset/failing); and shows a confirmation with the order number, tracking link, and a WhatsApp button with a prefilled message to the store's reception number.

**Why this priority**: Order placement is the core revenue loop. Together with US1 it forms the Minimum Viable Product.

**Independent Test**: With seeded menu/store/QR data, place a pickup cash order and a QR order with a proof image; verify payload validation, server totals, proof storage, webhook invocation/skip, confirmation, WhatsApp URL, and cart clearing; then exercise closed-store, delivery-disabled, missing QR, missing/invalid proof, sold-out, price-change, and invalid-input paths and verify no order is created.

**Acceptance Scenarios**:

1. **Given** a customer has configured items in the cart, **When** they open checkout, **Then** each line shows product, selected options, quantity, unit price, and line total, and the cart shows the order total in `Bs`.
2. **Given** the admin has delivery OFF, **When** the customer opens checkout, **Then** only pickup is offered and the delivery option is unavailable; a direct API submission with `DELIVERY` is rejected with `409 DELIVERY_UNAVAILABLE` and no order is created.
3. **Given** the admin has delivery ON, **When** the customer selects delivery, **Then** a delivery reference is required (1–200 chars) and the pickup time field is not required; when pickup is selected, a pickup time (1–40 chars) is required and the delivery reference is not.
4. **Given** valid cart items and customer details for pickup with cash on pickup, **When** the order is submitted, **Then** the server computes the total, creates the order with status `RECEIVED` and payment status `UNPAID`, shows the confirmation with order number, items, total, pickup time, tracking link, and a WhatsApp button with prefilled message to the store number, clears the cart, and triggers the Make webhook.
5. **Given** payment method QR, **When** the customer selects it, **Then** checkout displays the admin-managed payment QR image, the exact order total in `Bs`, and a "Ya pagué - Enviar comprobante" image upload; submitting requires a valid image (JPEG/PNG/WebP, ≤ 5 MB), uploads it privately, creates the order with payment status `PAYMENT_SUBMITTED`, and the webhook payload includes proof availability.
6. **Given** payment method QR and no QR image configured by the admin, **When** checkout loads or the order is submitted, **Then** QR payment is disabled with a clear message and the server rejects with `409 QR_NOT_CONFIGURED` and creates no order.
7. **Given** payment method QR and no proof file (or an invalid/oversized/wrong-type file), **When** the customer submits, **Then** the server rejects with `422 PROOF_REQUIRED` or `422 PROOF_INVALID`, creates no order, and the cart remains editable.
8. **Given** the store is outside business hours (`America/La_Paz`) or `acceptingOrders` is false, **When** the customer tries to place an order with a stale cart, **Then** the server rejects with `409 STORE_CLOSED` and no order is created.
9. **Given** a product or option became unavailable or the price changed after adding to cart, **When** the customer submits, **Then** the server returns the specific `409` error (`ITEM_UNAVAILABLE`, `OPTION_UNAVAILABLE`, `INVALID_SELECTION`, `PRICE_CHANGED` with current totals), no order is created, and the cart remains intact for review.
10. **Given** `MAKE_WEBHOOK_URL` is empty (development) or the webhook errors/times out, **When** a valid order is submitted, **Then** the order is still created and `201` returned, the response is unaffected, and the skip/failure is logged server-side.
11. **Given** the customer reloads the browser after adding items, **When** the menu loads again, **Then** the cart contents are restored from the same browser.

---

### User Story 3 - Track order status (Priority: P2)

After placing an order, the customer keeps the private tracking link (or stays on the confirmation page) and watches the order progress from `RECEIVED` to `PREPARING` to `READY` to `COMPLETED`, or sees a cancellation with reason. The page shows payment status (including "Comprobante enviado" for QR orders awaiting verification), pickup time or delivery reference, and refreshes automatically.

**Why this priority**: Customers waiting in or near the shop need to know when their drink is ready and whether their QR payment proof was received; this reduces counter and WhatsApp interruptions.

**Independent Test**: Open a valid tracking link, verify status, payment status, fulfillment info, items, totals, and timestamps; change status via admin API and verify the page updates within 10 seconds; verify invalid token shows generic not-found and no proof/customer/admin data leaks.

**Acceptance Scenarios**:

1. **Given** a customer just placed an order, **When** confirmation/tracking appears, **Then** it shows order number, status `RECEIVED`, payment method/status, pickup time or delivery reference, items/options/notes, total in `Bs`, created time, and the tracking link.
2. **Given** a valid tracking link, **When** an admin advances the order, **Then** tracking updates to the new status and timeline entry within 10 seconds without losing page state and announces the update.
3. **Given** a QR order with proof uploaded, **When** the customer views tracking, **Then** payment shows `PAYMENT_SUBMITTED` → "Comprobante enviado"; after admin verification it shows `PAID` → "Pagado".
4. **Given** an order is cancelled with reason, **When** the customer views tracking, **Then** status shows `CANCELLED` → "Cancelado" with reason and timestamp, and polling stops.
5. **Given** an invalid or unknown tracking token, **When** tracking is opened, **Then** a generic "Pedido no encontrado" page is shown with no order, customer, proof, or admin information.
6. **Given** a refresh fails due to network error, **When** the failure occurs, **Then** the last known status stays visible with an accessible error/retry notice and continued retry behavior.

---

### User Story 4 - Admin manage incoming orders and verify QR payments (Priority: P2)

An admin signs in with Supabase Auth (Admin only), sees active orders oldest-first with all preparation and fulfillment details, opens QR payment proofs via short-lived signed URLs, advances orders through `PREPARING` → `READY` → `COMPLETED`, cancels with a reason when needed, and marks payments as `PAID` or `UNPAID`. New orders appear without manual reload.

**Why this priority**: Without the admin board the shop cannot fulfill orders, review QR payment proofs, or operate the ordering loop.

**Independent Test**: Sign in as a seeded/provisioned Supabase Auth admin, place an order as a customer, verify it appears within 10 seconds; view its QR proof via signed URL; advance statuses and verify invalid transitions reject with conflict; cancel with reason and verify tracking; mark paid/unpaid; verify unauthenticated access denied and no customer auth exists.

**Acceptance Scenarios**:

1. **Given** an unauthenticated browser, **When** it opens `/admin/*` or calls any `/api/admin/*` endpoint (except login), **Then** the UI redirects to `/admin/login` and the API returns `401 UNAUTHENTICATED` with no order/customer/proof data.
2. **Given** valid Supabase Auth admin credentials, **When** the admin signs in, **Then** a session is established via Supabase SSR cookies and the admin lands on `/admin/orders`; sign-out clears the session and redirects to login.
3. **Given** an active admin on `/admin/orders`, **When** a new order is placed, **Then** it appears at the top of the new queue within 10 seconds showing order number, elapsed time, customer name and WhatsApp phone, fulfillment type with pickup time or delivery reference, order notes, items with options/item notes, status, payment method/status, and a "Ver comprobante" action for QR orders with proof.
4. **Given** a QR order with proof, **When** the admin opens the proof action, **Then** a short-lived signed URL (≤ 10 minutes) serves the private payment proof image.
5. **Given** an order is `RECEIVED`, **When** the admin selects "Iniciar preparación", **Then** status becomes `PREPARING` and an audit event with the admin's Supabase user id/email and timestamp is persisted atomically.
6. **Given** an order is `READY`, **When** the admin marks it `COMPLETED`, **Then** it leaves the active queue and appears in today's history (business date `America/La_Paz`).
7. **Given** an order is `RECEIVED`, `PREPARING`, or `READY`, **When** the admin cancels it with a trimmed reason (1–200 chars), **Then** status becomes `CANCELLED`, reason and actor are audited, and customer tracking shows it; cancellation without reason is rejected `422`.
8. **Given** an invalid/duplicate/skip transition or a concurrent update from another device, **When** submitted, **Then** the server returns `409 INVALID_TRANSITION` with `details.currentStatus`, state is unchanged, and the UI prompts a refresh.
9. **Given** a non-cancelled order, **When** the admin marks payment `PAID` or `UNPAID`, **Then** payment status updates without changing order status; on a cancelled order the server returns `409 ORDER_CANCELLED`.

---

### User Story 5 - Admin manage menu, store settings, delivery toggle, and QR image (Priority: P3)

An admin manages categories, products, option groups/options, and availability; edits the store's WhatsApp reception number, store name, accepting-orders toggle, and creator profile; toggles delivery ON/OFF and sees a reminder banner when delivery stays ON outside business hours or for more than 4 hours; and uploads/replaces the single payment QR image shown to all customers. Customer surfaces reflect changes immediately.

**Why this priority**: The shop must operate its menu, WhatsApp handoff, delivery availability, and QR payment without developer involvement. It completes the self-service MVP.

**Independent Test**: As admin, create/edit/archive menu entities and verify public menu/order behavior and snapshots; update WhatsApp number and verify customer WhatsApp links/message target; toggle delivery and verify checkout options and reminder banner logic (including controlled time and > 4h); upload QR and verify it appears on QR checkout; verify validation errors and Supabase/Storage failure handling.

**Acceptance Scenarios**:

1. **Given** an admin on `/admin/menu`, **When** they create a category and product with a required `SINGLE` option group, **Then** the product appears on the public menu in configured order with price `Bs` and orders at base + selected deltas.
2. **Given** an admin edits a product's name or price, **When** saved, **Then** new orders use the new data and previously placed orders retain their original snapshots and totals.
3. **Given** an admin archives a product or category, **When** customers load the menu, **Then** archived items are hidden while historical orders remain unchanged; nothing is hard-deleted.
4. **Given** an admin toggles a product/option unavailable, **When** customers load the menu, **Then** it shows "Agotado" and cannot be ordered; toggling back restores ordering.
5. **Given** an admin updates the WhatsApp reception number to a valid Bolivian number, **When** saved, **Then** the public store status and every customer WhatsApp button use the new number; invalid numbers are rejected with field errors.
6. **Given** an admin turns "accepting orders" OFF, **When** customers try to submit an order, **Then** the server rejects with `409 STORE_CLOSED`; turning it ON during business hours restores ordering.
7. **Given** an admin toggles delivery ON, **When** the toggle is saved, **Then** `deliveryEnabledAt` is recorded (and cleared when toggled OFF) and customer checkout enables delivery; the admin UI shows a reminder banner whenever delivery is ON outside business hours (`09:00–12:00` / `16:00–21:00` `America/La_Paz`) or has been continuously ON for more than 4 hours.
8. **Given** delivery is ON and the shop is open with delivery enabled less than 4 hours ago, **When** the admin views any admin page, **Then** no delivery reminder banner is shown.
9. **Given** an admin uploads a QR image (JPEG/PNG/WebP ≤ 5 MB) on `/admin/settings`, **When** saved, **Then** the single current QR image is stored/replaced in Supabase Storage and shown on QR checkout with the exact total and "Ya pagué - Enviar comprobante"; uploading a new image replaces the previous one and updates the timestamp.
10. **Given** the admin uploads an invalid QR file (wrong type, empty, > 5 MB) or Storage fails, **When** submitted, **Then** an accessible error is shown, the previous QR image and settings remain intact, and the server returns `422 PROOF_INVALID`/validation or `500 UPLOAD_FAILED` as appropriate.
11. **Given** an admin updates creator name/bio, **When** saved, **Then** `/nosotros` displays the updated "Perfil del Creador" content.
12. **Given** invalid menu or settings data (blank name, duplicate slug, out-of-range price, > 2 decimals, invalid selection limits, MULTI default option, two SINGLE defaults, invalid image URL, non-http image), **When** saved, **Then** accessible field-level errors are shown, the API returns `422` with field errors, and nothing is persisted.

---

### Edge Cases

- Business-hours boundaries in `America/La_Paz` (UTC-4): open when local time is `09:00 ≤ t < 12:00` or `16:00 ≤ t < 21:00`; closed otherwise. A request exactly at 12:00 or 21:00 is closed.
- Store closed (`acceptingOrders=false` or outside hours) while cart is open → menu browse allowed, checkout blocked with clear closed message and server `409 STORE_CLOSED`.
- Delivery toggled OFF while customer has delivery selected → checkout switches to pickup-only / blocks submit; server rejects stale `DELIVERY` with `409 DELIVERY_UNAVAILABLE`.
- Delivery toggled ON outside business hours or left ON > 4 hours → admin reminder banner visible on all admin pages; toggling OFF hides it; toggling ON again resets the 4-hour timer.
- Payment QR absent when QR selected → QR option disabled with message; server `409 QR_NOT_CONFIGURED`, no order.
- Payment proof missing, zero-byte, wrong MIME, > 5 MB, or corrupt image for QR → `422 PROOF_REQUIRED`/`PROOF_INVALID`, no order, no storage object left behind; proof supplied for cash → `422 PROOF_UNEXPECTED`, no order.
- Storage upload succeeds but DB insert fails → uploaded proof object is deleted best-effort; order/counter/events roll back.
- DB insert succeeds but Make webhook fails, times out, or URL empty → order remains `201`, warning logged; no duplicate webhook call on client retry unless a new order is created.
- Preview/signed proof URL expires after ≤ 10 minutes → admin can reopen order detail to obtain a fresh signed URL.
- Duplicate submission (double click/retry) → submit disabled while pending; retry after unknown outcome may create a second order the admin can cancel (documented MVP limitation).
- Empty cart, quantity 0 or > 20, > 20 lines, missing required options, unavailable product/option, price changed → blocked client and server side; cart preserved.
- Dine-in/table numbers are NOT part of this MVP; only `PICKUP` and `DELIVERY` fulfillments exist.
- Customer name/notes with Unicode/emoji/HTML → stored/rendered safely as plain text within length limits.
- Product image URL empty or fails → placeholder maintains layout; `javascript:`/non-http(s) URLs rejected.
- Admin uploads QR twice quickly → last completed upload becomes current; optimistic concurrency not required, responses serialize state.
- Supabase session expires mid-shift → next admin request returns `401`, UI redirects to `/admin/login` preserving intended path.
- Archived category hides all its products from public menu; products in inactive categories hidden; historical order snapshots remain intact.
- Invalid, short, long, or unknown tracking token → generic `404 ORDER_NOT_FOUND`, no data leakage.
- Admin attempts invalid transition (`RECEIVED → READY`, `COMPLETED → PREPARING`, `CANCELLED → READY`) or races another admin → exactly one succeeds; other gets `409`.
- Make webhook URL set to an unreachable/malicious host or slows > 3 s → timeout aborts, order succeeds, only configured server URL is ever called.
- WhatsApp prefilled URL includes Unicode/emoji/`&`/`?` in name/notes → values safely URL-encoded; phone digits only for `wa.me`.

## Requirements *(mandatory)*

### Functional Requirements

**Storefront & Catalog (M1)**

- **FR-001**: The system MUST display active categories (ordered by `displayOrder`, `createdAt`, `id`) and publicly visible products with name, description, price in `Bs`, optional image with fallback/alt, and availability on the public menu.
- **FR-002**: The system MUST let customers filter by category and search product name/description case- and accent-insensitively, showing an explicit empty state.
- **FR-003**: The system MUST present product option groups/options with `SINGLE`/`MULTI`, required, `minSelections`/`maxSelections`, defaults, and price deltas, preventing adding when invalid/unavailable.
- **FR-004**: The system MUST compute and expose live store status from fixed hours `09:00–12:00` and `16:00–21:00` in `America/La_Paz` (UTC-4) plus `acceptingOrders`, delivery availability, store name, address "Renato Prada 20, entre Eduardo Pérez y G. Pacheco" (Potosí, Bolivia), admin-editable WhatsApp number, QR image availability, and creator profile summary; ordering is available only when accepting orders is ON and the store is currently open.
- **FR-005**: The system MUST provide a public "Nosotros / Perfil del Creador" section/page describing Nuna Coffee, its location/hours, and the creator profile (name and bio from admin settings).

**Cart, Checkout & Orders (M2)**

- **FR-006**: Customers MUST be able to add configured products to a guest cart, change quantity (1–20), remove lines, see per-line and total prices, persist the cart across reloads in the same browser, and hold at most 20 distinct lines.
- **FR-007**: Checkout MUST collect full name (trimmed 2–60), phone/WhatsApp (Bolivian 7–8 national digits, optional `+591`/`591` prefix, spaces/hyphens; normalized `+591` + digits), fulfillment type (`PICKUP` or `DELIVERY`), pickup time (required for `PICKUP`, 1–40 chars) or delivery reference (required for `DELIVERY`, 1–200 chars), optional order notes (≤ 300 chars), payment method (`CASH_ON_PICKUP` or `QR`), and optional per-item notes (≤ 200 chars), with accessible validation.
- **FR-008**: Delivery MUST be selectable only when the admin `deliveryEnabled` toggle is ON; when OFF, checkout offers pickup only and the server MUST reject `DELIVERY` orders with `409 DELIVERY_UNAVAILABLE` and create no order.
- **FR-009**: Order creation MUST be rejected with `409 STORE_CLOSED` when `acceptingOrders` is false OR the current `America/La_Paz` time is outside `09:00–12:00` and `16:00–21:00`.
- **FR-010**: The system MUST validate at order creation server-side: product/option existence and public/available state, required/min/max/SINGLE selection rules, quantities, cart line limit, and price agreement with any client expected values; any failure creates no order and returns a specific error.
- **FR-011**: The system MUST compute all prices/totals exclusively on the server from current stored menu data: `unit = Product.basePriceCents + Σ selected Option.priceDeltaCents`, `line = unit × quantity`, `total = subtotal = Σ lines`, integer centavos, `currency = "BOB"`, tax-inclusive; client monetary fields are never persisted.
- **FR-012**: For `QR` payments, checkout MUST display the current admin-managed QR image (when configured), the exact order total in `Bs`, and a "Ya pagué - Enviar comprobante" image upload; the server MUST require a valid proof image (JPEG/PNG/WebP, > 0 bytes, ≤ 5 MB), reject QR when no QR image is configured (`409 QR_NOT_CONFIGURED`), reject missing proof (`422 PROOF_REQUIRED`), reject invalid proof (`422 PROOF_INVALID`), store the proof privately in Supabase Storage `payment-proofs`, and create the order with `paymentStatus = PAYMENT_SUBMITTED`.
- **FR-013**: For `CASH_ON_PICKUP` payments, checkout MUST NOT accept a proof file (reject with `422 PROOF_UNEXPECTED`) and MUST create the order with `paymentStatus = UNPAID`.
- **FR-014**: Order creation MUST run with verified upload + atomic DB writes: generate unique daily `Order.orderNumber` (`N-YYYYMMDD-NNN` by business date in `America/La_Paz`, zero-padded ≥ 3 digits, never reused), unique 32-char base64url `Order.trackingToken`, snapshot product/option names and prices into order items/options, persist `RECEIVED` status + initial `OrderStatusEvent` (`null → RECEIVED`), and clean up uploaded proof/rollback on any failure.
- **FR-015**: After a successful order/proof submission, the server MUST POST the order payload to `MAKE_WEBHOOK_URL` (server-side only, JSON per `contracts/integrations.md`, timeout ≤ 3 s); when the variable is empty the webhook MUST be skipped; any webhook failure/timeout MUST be logged and MUST NOT fail, delay beyond the timeout, or roll back the order.
- **FR-016**: The order confirmation MUST show order number, status, items/options/notes, totals in `Bs`, fulfillment details (pickup time or delivery reference), payment method/status, estimated/actual hours context, tracking link (`/order/{trackingToken}`), and a WhatsApp button with prefilled Spanish message to the admin-configured reception number (`https://wa.me/{digits}?text=...`); the cart MUST be cleared after `201`.
- **FR-017**: Order placement failures MUST return stable codes in the standard error envelope: `STORE_CLOSED`, `DELIVERY_UNAVAILABLE`, `QR_NOT_CONFIGURED` (409); `ITEM_UNAVAILABLE`, `OPTION_UNAVAILABLE`, `INVALID_SELECTION`, `CART_LIMIT_EXCEEDED`, `PRICE_CHANGED` (409); `PROOF_REQUIRED`, `PROOF_INVALID`, `PROOF_UNEXPECTED`, field validation (422); `UPLOAD_FAILED` (500) — each with actionable Spanish message and structured details where useful.

**Tracking (M3)**

- **FR-018**: The system MUST provide a customer tracking page reachable by private token showing current status, status timeline with `America/La_Paz` timestamps, items/options/notes, total, fulfillment type with pickup time or delivery reference, payment method and payment status (es-BO labels), plus a prefilled WhatsApp contact button (with customerName and storeWhatsappNumber), without exposing customer phone, admin identities, or payment proof URLs.
- **FR-019**: Tracking MUST refetch automatically at least every 10 seconds while status is `RECEIVED`, `PREPARING`, or `READY`, stop polling on `COMPLETED`/`CANCELLED`, refetch on focus, support manual refresh, and retain last known state with an error/retry notice if refreshes fail.
- **FR-020**: Unknown, malformed, or invalid tracking tokens MUST return `404 ORDER_NOT_FOUND` and render a generic "Pedido no encontrado" experience with no data.

**Admin Auth & Order Board (M4)**

- **FR-021**: Admin access MUST use Supabase Auth (email/password) for **Admin only**; customers MUST have no accounts/passwords; public sign-ups MUST be disabled; unauthenticated requests to `/api/admin/*` return `401 UNAUTHENTICATED`, non-allowlisted users (when allowlist enabled) return `403 FORBIDDEN`, admin UI routes redirect to `/admin/login`, and logout clears the Supabase session.
- **FR-022**: The admin order board MUST list active orders (`RECEIVED`, `PREPARING`, `READY`) oldest-first by `createdAt` then `orderNumber` with order number, elapsed time, customer name and WhatsApp phone, fulfillment type plus pickup time/delivery reference, order notes, items with options and item notes, status, payment method/status, and QR proof availability; it MUST support status filter tabs with counts and today's history (`COMPLETED`/`CANCELLED`, business date `America/La_Paz`, newest-first, pagination).
- **FR-023**: The board MUST refresh active orders/history within 10 seconds (polling ≤ 5 s while visible, refetch on focus/visibility) preserving scroll/filter/dialog state, with a non-blocking connection/retry notice on failure.
- **FR-024**: Admin order detail MUST include full data, ordered status-event history with admin email/id (or "Sistema") and timestamps, and for QR proofs a short-lived signed URL (TTL ≤ 10 minutes) generated server-side; proof objects MUST NOT be publicly accessible.
- **FR-025**: Admin status changes MUST follow allowed transitions (`RECEIVED → PREPARING → READY → COMPLETED`; `{RECEIVED, PREPARING, READY} → CANCELLED` with trimmed mandatory reason 1–200 chars); all other transitions return `409 INVALID_TRANSITION` with `details.currentStatus`; every change persists an `OrderStatusEvent` with actor `changedByAuthUserId`/`changedByEmail` atomically and updates `Order.status`/`statusUpdatedAt`/`updatedAt`.
- **FR-026**: Admins MUST be able to change `paymentStatus` between `PAID` and `UNPAID` on non-cancelled orders (cancelled → `409 ORDER_CANCELLED`) without changing order status; setting the same value is idempotent `200`.

**Store & Menu Administration (M5)**

- **FR-027**: Admins MUST be able to create, edit, reorder, activate/deactivate, archive, and permanently delete categories, products, option groups, and options with all field constraints in `data-model.md`, atomic nested product creation, slug conflict `409 SLUG_CONFLICT`, field-level `422` validation errors, and public visibility rules (`Product.isActive` AND active category; option active+available; etc.). Deleting a category with associated products MUST return `409 CATEGORY_HAS_PRODUCTS` with the Spanish message "No se puede eliminar la categoría porque tiene productos asociados. Elimínalos o muévelos primero." Deleting a product cascades its option groups/options and sets `order_items.product_id` to NULL while order snapshots remain intact; deleting option groups/options follows the same snapshot-preserving cascade/set-null rules. Deletions require an explicit confirmation modal in `/admin/menu`.
- **FR-028**: Admins MUST be able to toggle product and option availability; changes affect public menu and order validation immediately after commit.
- **FR-029**: Admins MUST be able to update store settings: `storeName`, `whatsappNumber` (Bolivian `+591` + 7–8 digits), `acceptingOrders`, `deliveryEnabled`, `creatorName`, `creatorBio`; address and business hours are fixed display values; public surfaces reflect changes immediately.
- **FR-030**: Toggling delivery ON MUST record `deliveryEnabledAt`; toggling OFF clears it. The server MUST compute delivery warnings `OUTSIDE_BUSINESS_HOURS` (delivery ON while closed per `America/La_Paz` hours) and `ENABLED_OVER_4_HOURS` (delivery ON continuously > 4 hours); the admin UI MUST show a reminder banner on admin pages whenever any warning is present.
- **FR-031**: Admins MUST be able to upload/replace a single payment QR image (JPEG/PNG/WebP, > 0 bytes, ≤ 5 MB) via `POST /api/admin/payment-qr`, stored in Supabase Storage bucket `payment-qr` (public read), with `paymentQrImagePath`/`paymentQrImageUrl`/`paymentQrUpdatedAt` updated atomically; invalid files return `422` and Storage failures return `500 UPLOAD_FAILED` leaving previous image/settings intact.
- **FR-032**: Active/inactive flags still hide entities from the public menu; permanent deletion is allowed only through admin-authenticated endpoints with confirmation and referential safeguards, and historical order snapshots MUST remain unchanged.

**Cross-Cutting**

- **FR-033**: The system MUST expose the OpenAPI 3.1 contract in-repo, validate all request bodies/queries/params/file metadata at the boundary, and return the consistent JSON error envelope with stable codes and HTTP statuses (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
- **FR-034**: The system MUST emit structured server logs with request IDs for order creation, webhook skip/success/failure, proof/QR uploads, status/payment changes, admin auth events, and menu/settings mutations, MUST NEVER log passwords, Supabase tokens, service-role keys, `MAKE_WEBHOOK_URL`, signed proof URLs, or full customer phone numbers, and MUST expose `GET /api/health`.
- **FR-035**: All customer and admin interfaces MUST be responsive from 360 px width, meet WCAG 2.1 AA for defined flows, use Spanish (`es-BO`) copy, format money as `Bs 0.00`, render business timestamps in `America/La_Paz`, and apply rate limits/security headers (global API, order creation, tracking, admin login, uploads) with Supabase RLS enabled and server-only secrets.

### Key Entities *(include if feature involves data)*

- **Category**: Menu grouping with name, unique slug, display order, active flag, timestamps; contains products.
- **Product**: Sellable item with category, name, unique slug, description, base price cents, optional image URL, display order, availability, active flag, timestamps; has option groups.
- **OptionGroup**: Customization group on a product with name, selection type (`SINGLE`/`MULTI`), required flag, min/max selections, display order, active flag, timestamps; contains options.
- **Option**: Selectable choice with group reference, name, price delta cents, default flag (SINGLE only, max one per group), availability, active flag, display order, timestamps.
- **StoreSettings**: Singleton configuration with store name, fixed address, WhatsApp reception number (`+591...`), accepting-orders flag, delivery enabled flag and enabled-at timestamp, single payment QR path/URL/updated timestamp, creator name/bio, update timestamp and admin auth user id.
- **Order**: Guest order with unique daily order number, unique private tracking token, customer name, normalized WhatsApp phone, fulfillment type (`PICKUP`/`DELIVERY`), pickup time or delivery reference, notes, status (`RECEIVED`/`PREPARING`/`READY`/`COMPLETED`/`CANCELLED`), payment method (`CASH_ON_PICKUP`/`QR`), payment status (`UNPAID`/`PAYMENT_SUBMITTED`/`PAID`), currency `BOB`, subtotal/total cents, payment proof metadata (private path, MIME, size, upload time), created/updated/status-updated timestamps.
- **OrderItem**: Snapshot line in an order with product reference (nullable), product name snapshot, unit price snapshot, quantity (1–20), line total, optional item note, created timestamp; has option snapshots.
- **OrderItemOption**: Snapshot of a selected option on an order item with option reference (nullable), option name snapshot, price delta snapshot.
- **OrderStatusEvent**: Immutable audit record with order reference, previous/new status, optional cancellation reason, acting Supabase Auth user id/email (nullable for system), created timestamp.
- **OrderCounter**: Per-business-date counter (`YYYYMMDD` in `America/La_Paz`) with last issued number and update timestamp for gap-free daily order numbers.
- **Admin (Supabase Auth user)**: Supabase-managed admin identity (`auth.users`) with email/password, provisioned manually; not a customer entity.
- **Storage objects**: `payment-qr` (public-read single current QR image) and `payment-proofs` (private proof images per order).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time customer on a 360 px mobile viewport can browse, configure an item, and complete a checkout (cash or QR proof) in under 3 minutes without assistance (≥ 90% task completion with at least 5 participants).
- **SC-002**: 95% of menu page loads show interactive, priced menu content within 2 seconds on a simulated typical mobile connection.
- **SC-003**: 100% of submitted orders in automated tests have totals equal to server-computed current menu prices; zero client-supplied prices/totals are persisted.
- **SC-004**: Admin board shows new orders within 10 seconds in ≥ 95% of automated timing checks, and ≥ 95% of tracking pages reflect status changes within 10 seconds.
- **SC-005**: 100% of invalid status transitions are rejected; 50 concurrent order creations within one business day produce 50 unique, gap-free order numbers and distinct tracking tokens.
- **SC-006**: 100% of attempts to order when closed/outside hours (`STORE_CLOSED`), with delivery disabled (`DELIVERY_UNAVAILABLE`), with unavailable product/option, or with stale prices are rejected with no order created and cart preserved.
- **SC-007**: 100% of QR order attempts without a configured QR image or valid proof image are rejected with no order; valid proofs are stored only in the private bucket and accessible only via admin signed URLs generated with TTL ≤ 10 minutes; public responses expose no customer phone, proof URL, or admin data (tracking exposes customerName and storeWhatsappNumber only for the WhatsApp contact button).
- **SC-008**: 100% of valid order submissions still succeed (`201`, persisted) when `MAKE_WEBHOOK_URL` is empty or the webhook returns an error or exceeds the timeout; in success cases the webhook is invoked once with the contract payload.
- **SC-009**: Delivery reminder warnings/banner appear in 100% of tests where delivery is ON outside `09:00–12:00`/`16:00–21:00` `America/La_Paz` or continuously ON for > 4 hours, and are absent when delivery is OFF or within valid open hours under 4 hours.
- **SC-010**: Automated accessibility checks report zero critical/serious WCAG 2.1 AA violations on customer flows (menu, product, checkout incl. QR upload, tracking, Nosotros) and admin login/board/menu/settings; primary flows are keyboard-completable.
- **SC-011**: Automated end-to-end suites for browse → checkout (cash & QR) → track, admin board + proof review + transitions, admin settings/delivery warning/QR upload, and admin menu availability toggle pass on every merge.
- **SC-012**: 100% of tested admin menu/settings edits appear on customer surfaces without developer intervention and preserve historical order snapshots.

## Assumptions

- Single Nuna Coffee branch at the owner's house in Potosí, Bolivia: "Renato Prada 20, entre Eduardo Pérez y G. Pacheco"; one currency (`BOB`), one timezone (`America/La_Paz`, UTC-4, no DST), Spanish (`es-BO`) UI copy, tax-inclusive prices.
- Business hours are fixed at 09:00–12:00 and 16:00–21:00 local time; orders can be placed only when open and `acceptingOrders` is ON.
- Customers order as guests with no accounts, passwords, loyalty, promotions, or saved addresses.
- Payment is cash on pickup/delivery or QR transfer (Yape/BNB/Banco Unión/etc.); the admin uploads a single QR image that may combine/represent the accepted QR options, and payment verification is manual by the admin based on the uploaded proof. No payment gateway/API integration is in scope.
- The Make webhook (`MAKE_WEBHOOK_URL`) is optional in development; when present it receives order/proof details for downstream automation. The app never depends on Make for order success.
- Supabase hosts PostgreSQL, Admin Auth, and Storage; admin accounts are provisioned manually (sign-ups disabled) with optional `ADMIN_EMAILS` allowlist. Vercel hosts the Next.js app.
- Product images are optional external URLs; Storage uploads are only for the payment QR image and customer payment proofs (no product image uploads).
- Pickup time and delivery reference are customer-entered text validated by length (no delivery routing, slot capacity, or distance/fee calculation).
- Customers/admins use modern evergreen browsers with internet; polling ≤ 10 s is acceptable, no WebSocket/SSE.
- Scale: one branch, ~200 orders/day, ≤ 50 concurrent users; Supabase free/pro tier limits and Vercel serverless limits are sufficient. Uploads ≤ 5 MB fit route-handler request limits.
- Spec Kit workflow artifacts and the OpenAPI contract drive implementation; no application source exists before `/speckit-implement`.
