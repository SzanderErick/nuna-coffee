# Module Spec M1 — Digital Menu & Storefront

**Module**: M1 · **User Story**: US1 (Priority P1) · **Umbrella spec**: [`../spec.md`](../spec.md)

## Purpose

Give customers a fast, accurate, mobile-first view of Nuna Coffee's menu and shop information: live
open/closed status based on Potosí business hours, address, WhatsApp contact, delivery availability,
menu search/filter, product customization rules with live pricing, and the "Nosotros / Perfil del
Creador" page. Browsing requires no account.

## User Scenarios & Testing

### Story M1 — Browse the menu and learn about Nuna Coffee (P1)

A customer opens `/`, sees the store header/banner (Nuna Coffee, "Renato Prada 20, entre Eduardo
Pérez y G. Pacheco", hours 09:00–12:00 / 16:00–21:00, live open/closed badge, WhatsApp number,
delivery ON/OFF), scans categories, searches "cafe", opens Latte to configure size/extras with live
price, sees sold-out items, and visits `/nosotros` to read the brand story and creator profile.

**Independent Test**: With seeded menu/settings and fixed clock injection, load `/` at 10:30
(open), 13:00 (closed), 09:00/12:00/16:00/21:00 boundaries; search/filter; open customizable
product and verify required/max rules, live price, unavailable states; open `/nosotros` and verify
brand, address, hours, creator name/bio; run axe/keyboard checks — no order placement.

**Acceptance Scenarios**:

1. **Given** active categories/products exist, **When** the menu loads, **Then** categories appear
   in `displayOrder` (ties `createdAt`, `id`) and products in `displayOrder` with name, description,
   price formatted `Bs 0.00`, image or placeholder, and "Agotado" badge for unavailable items.
2. **Given** store settings, **When** any customer page renders the header/store status, **Then** it
   shows store name, fixed address, hours, live open/closed status, admin-editable WhatsApp number,
   delivery availability, and ordering availability (`orderingAvailable = acceptingOrders &&
   isOpenNow`).
3. **Given** local time in `America/La_Paz` is 09:00, 11:59, 16:00, or 20:59, **When** store status
   is computed, **Then** `isOpenNow` is true; at 08:59, 12:00, 15:59, 21:00, or 22:00 it is false.
4. **Given** a product has a required `SINGLE` group with a default, **When** opened, **Then** the
   default is preselected, configured price includes its delta, and the product cannot be added
   until required selections are valid; a required group without default requires a choice.
5. **Given** a `MULTI` group with `maxSelections = 2`, **When** the customer tries a third option,
   **Then** selection is prevented with an explanatory message; fewer than `minSelections` blocks
   adding when required.
6. **Given** an option is unavailable, **When** the product is opened, **Then** the option is
   disabled with "Agotado" and excluded from the price/add.
7. **Given** search term `cafe`, **When** typed, **Then** "Café del Día" matches (case/accent
   insensitive); a non-matching term shows "No encontramos productos" with clear-search action.
8. **Given** the customer visits `/nosotros`, **When** the page loads, **Then** it shows the Nuna
   Coffee story, location/address, hours, contact/delivery info, and a "Perfil del Creador" section
   with `creatorName` and `creatorBio` from admin settings.
9. **Given** the store is closed/outside hours or `acceptingOrders=false`, **When** the menu loads,
   **Then** a prominent closed banner explains ordering is unavailable while browsing stays enabled.

### Edge Cases

- Category inactive/archived or product inactive → hidden publicly (product in inactive category
  hidden even if product active); product active + available in active category visible.
- Product with no option groups → addable directly with quantity.
- Required group has zero active/available options → group unavailable and product not addable.
- Option delta zero → shown as "Incluido"/no suffix; price unchanged.
- Image URL empty/unreachable → styled placeholder preserves layout; alt text accessible.
- Descriptions/names with accents/ñ/emoji → rendered safely as text (never HTML); search matches
  accent-insensitively.
- Store status fetch fails → menu shows error/retry state, never a false "open" claim.
- Timezone: client device in another timezone must still display the open/closed state computed for
  `America/La_Paz` (server-computed `isOpenNow`, client refresh ≤ 60 s and on focus).
- QR not configured → public status exposes `paymentQrImageUrl: null`; menu unaffected.

## Requirements

### Functional Requirements

- **FR-M1-01**: Public menu MUST expose only active categories, active products in active
  categories, active option groups, and active options, ordered by `displayOrder` then `createdAt`
  then `id`; unavailable items/options are included with `isAvailable: false`.
- **FR-M1-02**: Product cards MUST show name, description (when present), base price formatted
  `Bs 0.00` with "desde" indicator when available option deltas can raise the price, optional image
  with alt/placeholder, and availability state ("Agotado").
- **FR-M1-03**: Product view MUST list option groups with selection rules, required marker, price
  delta per option (`+ Bs 0.00` when > 0), default selection, unavailable state, and live configured
  unit price.
- **FR-M1-04**: The product UI MUST enforce `SINGLE`/`MULTI`, required, `minSelections`,
  `maxSelections`, and disabled unavailable products/options, with accessible messages and add
  action disabled until valid.
- **FR-M1-05**: Storefront MUST support category filtering ("Todos" + each active category) and
  case/accent-insensitive search over product name/description with clearable combined filters and
  an empty state.
- **FR-M1-06**: Public store status MUST expose `storeName`, fixed `address` ("Renato Prada 20,
  entre Eduardo Pérez y G. Pacheco"), fixed hours (`09:00–12:00` and `16:00–21:00`, timezone
  `America/La_Paz`, UTC-4), server-computed `isOpenNow` (`09:00 ≤ t < 12:00` or `16:00 ≤ t < 21:00`),
  `acceptingOrders`, `orderingAvailable`, `deliveryEnabled`, admin-editable `whatsappNumber`,
  `paymentQrImageUrl`/`paymentQrUpdatedAt`, and creator name/bio.
- **FR-M1-07**: The customer UI MUST show a closed banner when `orderingAvailable = false` and
  display the delivery availability hint ("Delivery disponible" / "Solo recojo").
- **FR-M1-08**: The `/nosotros` page MUST show the Nuna Coffee brand story, location/address/hours,
  and a "Perfil del Creador" section populated from admin-editable settings, with semantic landmarks
  and accessible headings.
- **FR-M1-09**: All M1 screens MUST define loading skeleton, empty, and error/retry states, keep
  previous menu data during background refresh, be usable from 360 px upward, meet WCAG 2.1 AA,
  use `es-BO` copy, format money as `Bs 0.00`, and show `America/La_Paz` times.

### Key Data (see `data-model.md`)

`Category`, `Product`, `OptionGroup`, `Option`, public projection of `StoreSettings` (including
`StoreSettings.storeName`, `StoreSettings.address`, `StoreSettings.whatsappNumber`,
`StoreSettings.acceptingOrders`, `StoreSettings.deliveryEnabled`,
`StoreSettings.paymentQrImageUrl`, `StoreSettings.paymentQrUpdatedAt`, `StoreSettings.creatorName`,
`StoreSettings.creatorBio`), and fixed `BusinessHours`.

## Success Criteria

- **SC-M1-01**: 95% of menu loads render interactive, priced content within 2 seconds on a simulated
  mobile connection.
- **SC-M1-02**: 100% of unavailable product/option combinations are non-selectable in component
  tests.
- **SC-M1-03**: Store-hours unit tests cover every boundary (`08:59`, `09:00`, `11:59`, `12:00`,
  `15:59`, `16:00`, `20:59`, `21:00`, `22:00`) in `America/La_Paz` with 100% pass.
- **SC-M1-04**: Automated axe checks report zero critical/serious violations on `/`, product dialog,
  and `/nosotros`; browse-and-configure is keyboard-completable.
- **SC-M1-05**: Search "cafe" returns seeded "Café" products; `/nosotros` shows seeded creator
  name/bio and address string in automated tests.

## Assumptions

- One branch, one menu, one language (`es-BO`), prices tax-inclusive in `BOB`.
- Hours are fixed values in code/config (09:00–12:00, 16:00–21:00 `America/La_Paz`); only address
  and hours are display constants, not editable in admin.
- `whatsappNumber` and `creatorName`/`creatorBio` are admin-editable settings.
- Menu freshness: refetch on mount/focus and every 30 s while visible; ordering availability and
  price/availability are always re-validated server-side at checkout.
