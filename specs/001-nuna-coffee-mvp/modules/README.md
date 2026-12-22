# Nuna Coffee MVP — Module Specs

This directory contains the modular specifications for `001-nuna-coffee-mvp`. The umbrella
specification is [`../spec.md`](../spec.md). Each module spec elaborates the **WHAT** and **WHY** for
one independently testable slice of the MVP and uses module-scoped requirement IDs
(`FR-M<module>-<nn>`).

**Confirmed stack**: Next.js (App Router) + TypeScript + Tailwind CSS on Vercel, Supabase
(PostgreSQL, Admin-only Auth, Storage for payment QR and proofs), server-side Make webhook
(`MAKE_WEBHOOK_URL`, optional in development).

## Module Index

| # | Module | Spec | Primary user story | Priority | Public/admin surface |
|---|--------|------|--------------------|----------|----------------------|
| M1 | Digital Menu & Storefront | [01-menu-catalog.md](./01-menu-catalog.md) | US1 | P1 | Public menu, product config, search/filter, live store status/hours/address/WhatsApp, "Nosotros / Perfil del Creador" |
| M2 | Cart & Order Placement | [02-cart-ordering.md](./02-cart-ordering.md) | US2 | P1 | Guest cart, checkout, pickup/delivery rule, cash/QR payment + proof upload, Make webhook, WhatsApp button, confirmation |
| M3 | Customer Order Tracking | [03-order-tracking.md](./03-order-tracking.md) | US3 | P2 | Private tracking page, payment/status timeline, polling |
| M4 | Admin Order Board | [04-staff-order-board.md](./04-staff-order-board.md) | US4 | P2 | Supabase Auth admin sign-in, live order queue, proof review, transitions, cancellation, payment verification |
| M5 | Store & Menu Administration | [05-store-admin.md](./05-store-admin.md) | US5 | P3 | Menu CRUD/archive, availability, store settings, WhatsApp number, delivery toggle + reminder banner, QR upload, creator profile |

## Ownership Boundaries

- **M1 (Storefront)** owns public reads: categories, products, option groups/options, live store
  status (hours, address, WhatsApp, delivery flag, QR URL, creator info), and `/nosotros`.
- **M2 (Ordering)** owns cart state, checkout validation, server-authoritative pricing, delivery
  toggle enforcement, QR/proof handling, order creation, order-number/token, snapshots, Make
  webhook, WhatsApp URL, and confirmation.
- **M3 (Tracking)** owns the public read-only view of one order by private token and refresh
  behavior.
- **M4 (Admin Orders)** owns Supabase Auth admin sessions, the active/history order queue, proof
  signed-URL access, status transitions, cancellation, payment verification, and audit history.
- **M5 (Admin Store)** owns menu mutations, availability, store settings (including editable
  WhatsApp number and creator profile), delivery toggle/warnings, and payment QR upload/replace.

## Dependency Rules

1. Every module may use the shared kernel (`src/lib/domain/*`: money, hours/time, normalizers,
   errors, ids) and the server-only Supabase helpers (`src/lib/supabase/*`). Client components MUST
   NOT import server-only modules or service-role clients.
2. Modules MUST NOT read/write another module's internal components or bypass public module
   services; order creation goes through M2's order service, order state mutations through M4/M2's
   order service, and menu reads/writes through M1/M5 public services.
3. The HTTP contract in [`../contracts/openapi.yaml`](../contracts/openapi.yaml) and integration
   rules in [`../contracts/integrations.md`](../contracts/integrations.md) are the only integration
   surfaces between UI and server handlers.
4. Admin authentication is shared foundation using Supabase Auth (`@supabase/ssr`), specified in
   [`04-staff-order-board.md`](./04-staff-order-board.md#admin-authentication). There is NO customer
   authentication.
5. Out-of-scope items (payment gateways, delivery routing, customer accounts, loyalty, promotions,
   multi-branch, SMS/email, WebSockets/SSE) MUST NOT be added without a constitution amendment and
   a new feature spec.

## Traceability

| Module requirement range | Umbrella requirements |
|--------------------------|-----------------------|
| `FR-M1-01` – `FR-M1-09` | `FR-001` – `FR-005`, `FR-035` |
| `FR-M2-01` – `FR-M2-14` | `FR-006` – `FR-017`, `FR-033`, `FR-034`, `FR-035` |
| `FR-M3-01` – `FR-M3-07` | `FR-018` – `FR-020`, `FR-035` |
| `FR-M4-01` – `FR-M4-11` | `FR-021` – `FR-026`, `FR-033`, `FR-034`, `FR-035` |
| `FR-M5-01` – `FR-M5-12` | `FR-027` – `FR-032`, `FR-033`, `FR-034`, `FR-035` |
