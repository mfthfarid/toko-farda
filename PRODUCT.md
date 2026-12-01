# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Local retail shoppers (general public) browsing and ordering groceries and daily goods from Toko Farda for store pickup or local delivery. Initial focus is on retail buyers; wholesale or reseller features are not an initial priority.

## Product Purpose

Customer-facing web storefront (`web_app`) for Toko Farda, complementing the store's mobile POS (`mobile_app`) and Go backend (`backend_api`). It enables customers to browse products by category, view multi-unit pricing and real-time stock, and complete orders through a cart and checkout flow for store pickup or local delivery.

## Positioning

Direct storefront connected to Toko Farda's unified inventory and multi-unit pricing system, keeping online stock availability and unit options aligned with the in-store POS.

## Operating Context

Customers browse and order everyday groceries and household goods for either in-store pickup or local delivery. All storefront copy is in Indonesian (Bahasa Indonesia) with prices formatted in IDR (`Rp`).

## Capabilities and Constraints

- **Confirmed capabilities:** Category-based product browsing, multi-unit pricing and real-time stock visibility, shopping cart, pre-login shipping fee estimation, and checkout for store pickup or local delivery.
- **Authentication & checkout flow:** Visitors can browse the product catalog, categories, prices, and stock, add items to the cart, and view shipping fee estimates without logging in. Login is required when proceeding to checkout.
- **Audience scope:** Prioritizes retail shoppers / general public first; wholesale or reseller features are not part of the initial priority.
- **Language & currency:** Indonesian (Bahasa Indonesia) UI copy and IDR (`Rp`) currency formatting.
- **Responsive design & device support:**
  - Uses a **mobile-first** approach, as primary usage is targeted on smartphones.
  - Must be responsive and comfortable across small smartphones, large smartphones, tablets, laptops, and desktops.
  - Desktop layouts must not be a scaled-up version of mobile; layout, navigation, catalog column counts, and space utilization must adapt appropriately to the viewport size.
  - All pages and core flows—including catalog, product detail, cart, and checkout—must remain easy to use across all screen sizes.
  - Avoid horizontal overflow, clipped elements, overly small text, and hard-to-tap buttons/touch targets.
  - Define breakpoints based on layout and content needs rather than targeting specific device models.
- **Web app boundary:** `web_app` is a React 19 + Vite application within the `toko-farda` workspace alongside `backend_api` (Go) and `mobile_app`.
- **Undecided product facts:**
  - Shipping fee calculation rules and delivery coverage areas (estimates must be visible before login, but the calculation rules and coverage area are not yet determined).
  - Payment methods: online payment (QRIS, virtual account, e-wallet, etc.) vs. pay-at-pickup / COD.
  - Post-login account features (such as order history) beyond the checkout login requirement.

## Brand Commitments

- Preserve the store name **Toko Farda**.

## Evidence on Hand

- `README.md`: Defines `toko-farda` as a store management application with a mobile POS and a customer-facing web interface.
- `web_app/`: React 19 + Vite project scaffold (currently the default starter template with no custom storefront UI yet).
- `backend_api/`: Go backend with database migrations for `users`, `categories`, `products`, `units`, `product_units`, `price_histories`, `transactions`, and related store entities.
- **Absences:** No store logo, real product catalog photos, or customer testimonials exist in `web_app` yet; future work must not fabricate them.

## Product Principles

1. **Inventory truth first:** Multi-unit pricing and stock counts must reflect real backend/POS state without misleading availability.
2. **Frictionless everyday shopping:** Browsing categories, choosing units, and checking out for pickup or delivery should be clear and fast for local shoppers.
3. **Consistent local language:** Use natural Bahasa Indonesia and `Rp` (IDR) formatting across all customer-facing copy.
4. **No fabricated proof or policies:** Represent only confirmed store capabilities, assets, and fulfillment options.
