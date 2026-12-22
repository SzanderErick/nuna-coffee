# Module Spec M5 — Store & Menu Administration

**Module**: M5 · **User Story**: US5 (Priority P3) · **Umbrella spec**: [`../spec.md`](../spec.md)

## Purpose

Let the Nuna Coffee admin run the shop without a developer: manage categories, products, option
groups/options, and availability; update the WhatsApp reception number, store name, accepting-orders
toggle, and creator profile; turn delivery ON/OFF with reminder warnings; and upload/replace the
single payment QR image shown to all customers, backed by Supabase Storage.

## User Scenarios & Testing

### Story M5 — Admin manage menu, store settings, delivery toggle, and QR image (P3)

An admin signs in, opens `/admin/menu` to create/edit/archive menu entities and toggle availability,
and `/admin/settings` to manage store name, WhatsApp number, accepting orders, delivery, creator
profile, and QR image. A reminder banner appears across admin pages whenever delivery is ON outside
business hours or has been continuously ON for more than 4 hours. Every change is reflected on
customer surfaces immediately.

**Independent Test**: Sign in as admin; create/edit/archive menu entities and verify public menu,
pricing, snapshots, and validation; update WhatsApp number and verify customer WhatsApp links;
toggle delivery and at controlled times verify checkout options and reminder banner
(outside hours, > 4h, open+<4h, OFF); upload/replace QR and verify QR checkout displays the new
image; update creator fields and verify `/nosotros`; simulate invalid uploads/Storage failure.

**Acceptance Scenarios**:

1. **Given** `/admin/menu` loads, **When** data is fetched, **Then** all categories (active and
   archived) with products, option groups, options, display orders, and availability toggles are
   shown with create/edit/reorder/archive actions.
2. **Given** admin creates category "Temporada" (`temporada`, order 3) and product "Latte de avena"
   (price `Bs 28.00`, required `SINGLE` "Tamaño": Regular +0, Grande +Bs 5), **When** saved, **Then**
   public menu shows it ordered with "desde Bs 28.00" and checkout prices Regular Bs 28.00 / Grande
   Bs 33.00; duplicate/invalid slugs rejected.
3. **Given** admin edits product price from Bs 28.00 to Bs 30.00, **When** saved, **Then** public
   menu shows new price, past orders keep snapshots/totals, and stale cart submission gets `409
   PRICE_CHANGED` with current total.
4. **Given** admin archives a product or category, **When** saved, **Then** it hides from public
   menu (category archive also hides its products), past orders remain unchanged, admin list marks
   archived, and reactivation restores visibility (subject to active state).
5. **Given** admin toggles product/option availability off, **When** customers load menu, **Then**
   "Agotado" shows and checkout rejects; toggling on restores ordering.
6. **Given** admin edits WhatsApp reception number to a valid Bolivian number (e.g., `+591 71234567`
   input), **When** saved, **Then** stored normalized `+59171234567`, public store status and all
   new customer WhatsApp buttons use it; invalid number → `422` field error.
7. **Given** admin sets `acceptingOrders=false`, **When** saved, **Then** public store shows closed
   for ordering and checkout returns `409 STORE_CLOSED`; re-enabling during business hours restores.
8. **Given** admin toggles delivery ON at 10:00 (open), **When** saved, **Then**
   `deliveryEnabledAt=10:00`, public `deliveryEnabled=true`, checkout offers delivery, and no banner
   appears at 11:00 or 13:30 (same open/4h rules: at 13:30 if still ON it is outside hours → banner).
9. **Given** delivery has been ON since 10:00, **When** admin views any admin page at 14:05
   (closed) or 14:01 (if open) / after 10:00+4h, **Then** reminder banner shows "Delivery está
   activado fuera del horario de atención" and/or "Delivery lleva más de 4 horas activado"; toggling
   delivery OFF clears banner and `deliveryEnabledAt`; toggling ON again resets the 4-hour timer.
10. **Given** admin uploads a QR image (JPEG/PNG/WebP ≤ 5 MB) on `/admin/settings`, **When** saved,
    **Then** it is stored in public bucket `payment-qr` as the single current image,
    `paymentQrImagePath`/`paymentQrImageUrl`/`paymentQrUpdatedAt` update, customer QR checkout shows
    the new image immediately, and uploading again replaces the previous image.
11. **Given** admin uploads an empty/wrong-type/>5 MB QR file, **When** submitted, **Then** `422
    PROOF_INVALID` (or `VALIDATION_ERROR`) with accessible error, previous image/settings intact; if
    Supabase Storage fails → `500 UPLOAD_FAILED`, nothing changed.
12. **Given** admin updates `creatorName`/`creatorBio`, **When** saved, **Then** `/nosotros`
    "Perfil del Creador" updates; invalid (blank name, bio >600) → `422`.
13. **Given** admin submits invalid menu data (blank name, duplicate slug, price 0 or > Bs 10,000,
    >2 decimals, negative delta, invalid selection limits, MULTI default option, two SINGLE
    defaults, `javascript:` image URL), **When** saved, **Then** field-level errors, nothing
    persisted.
14. **Given** the admin list shows equal `displayOrder`, **When** rendered, **Then** deterministic
    tie-break by `createdAt` then `id`.

### Edge Cases

- Price input "28.5"/"28,50" → `2850` centavos; invalid/>2 decimals rejected.
- Slug generation accent-stripped ("Café del Día" → "cafe-del-dia"); editable but must match kebab
  regex, length limits, and be unique (categories and products each globally unique).
- Moving product to archived category allowed but product hidden publicly (warning shown).
- Product with no option groups saved/orderable directly; required group with zero active options
  makes product non-orderable until fixed.
- Editing product in active carts → next checkout receives `409` errors as specified.
- Archived/renamed entities referenced by old orders → snapshots preserved.
- WhatsApp number input with spaces/hyphens/`+591` prefix → normalized `+591` + 7–8 digits.
- Delivery toggled ON then OFF quickly → `deliveryEnabledAt` null; banner hidden.
- Delivery ON outside hours even if enabled < 4h → `OUTSIDE_BUSINESS_HOURS` warning; ON during open
  hours > 4h → `ENABLED_OVER_4_HOURS`; both may appear simultaneously (e.g., enabled 4.5h ago and
  now outside hours).
- Boundary times: `deliveryEnabledAt` exactly 4h ago → not over 4h (> not ≥); open boundaries use
  `09:00 ≤ t < 12:00` and `16:00 ≤ t < 21:00` `America/La_Paz`.
- QR upload replaces `current.<ext>`; if extension changes, public URL uses updated path/version;
  old object cleanup best-effort (single current image referenced by settings).
- Setting delivery ON/OFF, QR upload, WhatsApp change while customers have pages open → customers
  see changes on next refetch/checkout validation; order validation authoritative.
- Admin settings GET/PATCH or upload without session → `401`; non-allowlisted → `403`.
- Update with unknown ids → `404`; no optimistic concurrency (last write wins) but writes serialize
  per request.

## Requirements

### Functional Requirements

- **FR-M5-01**: `GET /api/admin/menu` MUST return all categories (active + archived) with nested
  products and option groups/options ordered deterministically, for the admin menu management UI at
  `/admin/menu`.
- **FR-M5-02**: Admin MUST be able to create/update/archive (soft delete via `isActive=false`)
  categories with `Category.name` (trimmed 1–60), `Category.slug` (unique kebab 1–60, auto-suggested
  accent-stripped), `Category.displayOrder` (≥ 0), `Category.isActive`; duplicate slug → `409
  SLUG_CONFLICT`.
- **FR-M5-03**: Admin MUST be able to create/update/archive products with `Product.categoryId`
  (existing category), `Product.name` (trimmed 1–80), `Product.slug` (globally unique kebab 1–80),
  `Product.description` (nullable ≤ 300), `Product.basePriceCents` (integer 100–1,000,000, UI accepts
  Bs with ≤ 2 decimals), `Product.imageUrl` (nullable ≤ 500, absolute `http(s)://` only),
  `Product.displayOrder` (≥ 0), `Product.isAvailable`, `Product.isActive`; optional nested
  `optionGroups` on create persisted atomically (rollback on any validation failure).
- **FR-M5-04**: Admin MUST be able to create/update/archive option groups with `OptionGroup.name`
  (trimmed 1–60), `OptionGroup.selectionType` (`SINGLE`|`MULTI`), `OptionGroup.isRequired`,
  `OptionGroup.minSelections` (0–10), `OptionGroup.maxSelections` (1–10), `OptionGroup.displayOrder`
  (≥ 0), `OptionGroup.isActive`; invariants: `SINGLE ⇒ max = 1` and `min = isRequired ? 1 : 0`;
  `MULTI ⇒ min ≤ max`; `isRequired ⇔ minSelections ≥ 1`; violations → `422
  INVALID_SELECTION_RULES`.
- **FR-M5-05**: Admin MUST be able to create/update/archive options with `Option.name` (trimmed
  1–60), `Option.priceDeltaCents` (integer 0–100,000), `Option.isDefault` (SINGLE groups only → else
  `422 INVALID_DEFAULT_OPTION`; at most one default per group → else `422
  DEFAULT_OPTION_CONFLICT`), `Option.isAvailable`, `Option.isActive`, `Option.displayOrder` (≥ 0).
- **FR-M5-06**: Admin MUST be able to toggle `Product.isAvailable` and `Option.isAvailable` via
  dedicated endpoints; changes apply immediately to public menu and all order validations.
- **FR-M5-07**: Public visibility rules MUST hold: product public iff `Product.isActive = true` AND
  its `Category.isActive = true`; option selectable iff `Option.isActive` AND `Option.isAvailable`
  AND `OptionGroup.isActive` AND product public; archived entities remain editable/reactivatable and
  preserved in order snapshots.
- **FR-M5-08**: Admin MUST be able to read/update settings (`GET/PATCH /api/admin/settings`):
  `StoreSettings.storeName` (trimmed 1–60), `StoreSettings.whatsappNumber` (normalized `^\+591\d{7,8}$`,
  accepting spaces/hyphens/optional `+591` input), `StoreSettings.acceptingOrders` (boolean),
  `StoreSettings.deliveryEnabled` (boolean), `StoreSettings.creatorName` (trimmed 1–80),
  `StoreSettings.creatorBio` (trimmed 1–600); `StoreSettings.address` is fixed/read-only
  ("Renato Prada 20, entre Eduardo Pérez y G. Pacheco"); updates set `StoreSettings.updatedAt` and
  `StoreSettings.updatedByAuthUserId`.
- **FR-M5-09**: Delivery toggle MUST maintain `StoreSettings.deliveryEnabledAt`: when toggled from OFF
  to ON set to current UTC timestamp; when toggled OFF set null; idempotent ON keeps existing
  timestamp (does not reset timer); settings GET MUST include server-computed `isOpenNow` and
  `deliveryWarnings` array containing `OUTSIDE_BUSINESS_HOURS` when enabled and outside
  `09:00–12:00`/`16:00–21:00` `America/La_Paz`, and `ENABLED_OVER_4_HOURS` when enabled and
  `now − deliveryEnabledAt > 4 hours`; admin UI MUST show a reminder banner on admin pages whenever
  the array is non-empty.
- **FR-M5-10**: Admin MUST be able to upload/replace the single payment QR image via
  `POST /api/admin/payment-qr` (`multipart/form-data`, file field `file`): validate MIME
  `image/jpeg|image/png|image/webp`, non-empty, ≤ 5,242,880 bytes (`422 PROOF_INVALID`/validation),
  upload with service-role client to Supabase Storage bucket `payment-qr` (public read) as the
  current object, update `StoreSettings.paymentQrImagePath`, `StoreSettings.paymentQrImageUrl`,
  `StoreSettings.paymentQrUpdatedAt`, `updatedAt`, `updatedByAuthUserId`; Storage error → `500
  UPLOAD_FAILED` leaving previous state intact; response `PaymentQrResponse`.
- **FR-M5-11**: All admin mutations MUST validate server-side, return `422 VALIDATION_ERROR` with
  field-level `fieldErrors` for constraint violations, `409 SLUG_CONFLICT` for duplicate slugs, `404
  NOT_FOUND`/`CATEGORY_NOT_FOUND`/`PRODUCT_NOT_FOUND`/`OPTION_GROUP_NOT_FOUND`/`OPTION_NOT_FOUND`
  for unknown ids, `401 UNAUTHENTICATED`/`403 FORBIDDEN` for auth, and persist atomically (nested
  product creation single transaction).
- **FR-M5-12**: Admin pages `/admin/menu` and `/admin/settings` MUST be role-protected, mobile-usable
  from 360 px, WCAG 2.1 AA accessible, es-BO copy, Bs decimal input conversion, role/action states
  for loading/empty/error/success, and display the delivery reminder banner globally in the admin
  layout using settings polling/refetch (≤ 60 s and on navigation/focus).

### Key Data (see `data-model.md` & `contracts/integrations.md`)

`categories`, `products`, `option_groups`, `options`, `store_settings`, storage bucket `payment-qr`,
fixed `BusinessHours`, Supabase Auth admin user.

## Success Criteria

- **SC-M5-01**: 100% of menu/settings mutations in automated tests are visible on customer
  surfaces after commit; 100% of invalid payloads in FR-M5-02–FR-M5-10 are rejected without
  persistence.
- **SC-M5-02**: 100% of unauthenticated admin mutation calls return `401`; allowlisted check returns
  `403` when configured.
- **SC-M5-03**: Historical orders' items, options, and totals unchanged in 100% of tests after
  edit/re-price/archive of referenced menu entities.
- **SC-M5-04**: Delivery banner logic covers `OUTSIDE_BUSINESS_HOURS`, `ENABLED_OVER_4_HOURS`,
  both, and none across boundary/time-travel tests with 100% pass.
- **SC-M5-05**: QR upload replaces the single current image and public status reflects the new URL;
  invalid/failed uploads preserve previous state in 100% of tests.
- **SC-M5-06**: Admin can create a complete customizable product, toggle availability, update
  WhatsApp/delivery/QR/creator settings within 4 minutes without developer assistance.

## Assumptions

- Only one admin role exists; all authenticated/allowlisted admins have full access.
- No image uploads for products/creator (external URLs / text only); Supabase Storage is used only
  for payment QR and payment proofs.
- Business hours and address are fixed product constants, not admin-editable.
- No optimistic concurrency/scheduled menus/multi-language fields in MVP; writes serialize and
  return latest state; menu edits do not retroactively alter order snapshots.
