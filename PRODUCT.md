# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Local retail shoppers (general public) browsing and ordering groceries and daily goods from Toko Farda for store pickup or delivery. Initial focus is on retail buyers; wholesale or reseller features are not an initial priority.

## Product Purpose

Customer-facing web storefront (`web_app`) for Toko Farda, complementing the store's mobile POS and admin app (`mobile_app`) and the Go backend (`backend_api`). It enables customers to browse products by category, view multi-unit pricing and real-time stock, and complete orders through a cart and checkout flow for store pickup or delivery. Customers use it from the browser, with no app install required.

## Positioning

Direct storefront connected to Toko Farda's unified inventory and multi-unit pricing system, keeping online stock availability and unit options aligned with the in-store POS.

## Operating Context

Customers browse and order everyday groceries and household goods for either in-store pickup or delivery. All storefront copy is in Indonesian (Bahasa Indonesia) with prices formatted in IDR (`Rp`, for example `Rp28.000`).

## Capabilities and Constraints

- **Confirmed capabilities:** Category-based product browsing, multi-unit pricing and real-time stock visibility, shopping cart, pre-login shipping fee estimation, and checkout for store pickup or delivery.
- **Authentication & checkout flow:** Visitors can browse the product catalog, categories, prices, and stock, add items to the cart, and view shipping fee estimates without logging in. Login or registration is required when proceeding to checkout. Customers sign in with a WhatsApp number or email and a password. There is no social login (for example Google) in the initial release.
- **Fulfillment:** Two options: pickup at the store (no shipping fee) and delivery to the customer's address.
- **Shipping fee rules (configured by admin):**
  - Rules are managed by the store admin in `mobile_app`, stored and calculated by `backend_api`. `web_app` only sends the buyer's location and cart contents and displays the result.
  - Inside the city, the fee varies by distance (for example free under a certain number of kilometres, and different fees between distance ranges). The exact distances and amounts are set by the admin.
  - Delivery coverage may extend outside the city. How outside-city fees are calculated is not yet decided.
  - There is no separate service fee. Total = subtotal + shipping fee.
- **Payment methods (for now):** pay at the store (for pickup), cash on delivery (COD, for delivery), and QRIS. How QRIS operates (static QRIS with manual verification, or through a payment gateway) is not yet decided. Do not assume a specific payment provider.
- **Audience scope:** Prioritizes retail shoppers / general public first; wholesale or reseller features are not part of the initial priority.
- **Language & currency:** Indonesian (Bahasa Indonesia) UI copy and IDR (`Rp`) currency formatting.
- **Responsive design & device support:**
  - Uses a **mobile-first** approach, as primary usage is targeted on smartphones.
  - Must be responsive and comfortable across small smartphones, large smartphones, tablets, laptops, and desktops.
  - Desktop layouts must not be a scaled-up version of mobile; layout, navigation, catalog column counts, and space utilization must adapt appropriately to the viewport size.
  - All pages and core flows, including catalog, product detail, cart, and checkout, must remain easy to use across all screen sizes.
  - Avoid horizontal overflow, clipped elements, overly small text, and hard-to-tap buttons/touch targets.
  - Define breakpoints based on layout and content needs rather than targeting specific device models.
- **Web app boundary:** `web_app` is a React 19 + Vite application within the `toko-farda` workspace alongside `backend_api` (Go) and `mobile_app` (React Native CLI, the store's mobile app). `web_app` is deployed as static files and does not use server-side rendering.
- **Performance (priority):** Fast loading on mid-range phones and slow mobile networks is a top priority. Use route-based code splitting (`React.lazy`), asset optimization, and skeleton loading states. Motion is minimal and CSS-only. Concrete targets live in `DESIGN_HANDOFF.md`.
- **Pagination:** Long product and order lists are paged with a compact numbered pagination.
- **Error handling:** Friendly Indonesian pages for 404, 403, application errors, and server-unreachable states. Another customer's order or data must look exactly like a normal 404.
- **Sharing:** Open Graph link previews (`og:title`, `og:image`, etc.) for shared product links are a later improvement, not part of the initial release, to be provided through `backend_api` (Go) or reverse proxy meta-tag injection for crawlers/bots.
- **Undecided product facts:**
  - How the buyer's location is determined for distance-based shipping fees before login (choosing a district or sharing a map/GPS point).
  - Outside-city shipping fee calculation (manual rates per area, or an expedition service that may depend on item weight).
  - How QRIS operates and the resulting payment statuses.
  - Post-login account features beyond order history and saved addresses.
  - Physical store details (address, opening hours) and their source.
  - Final store logo and real photos.

## Brand Commitments

- Preserve the store name **Toko Farda**.

## Evidence on Hand

- `README.md`: Defines `toko-farda` as a store management application with a mobile POS and a customer-facing web interface.
- `web_app/`: React 19 + Vite project scaffold (currently the default starter template with no custom storefront UI yet).
- `backend_api/`: Go backend with database migrations for `users`, `categories`, `products`, `units`, `product_units`, `price_histories`, `transactions`, and related store entities. It was built first for the mobile POS, so its endpoints need a security review before being exposed to customers.
- `design/`: Approved Lovable mockups (HTML and screenshots) used as visual reference.
- `DESIGN_HANDOFF.md` and `AGENTS.md`: Implementation decisions (design tokens, routes, components, security, phases) and working rules for coding agents.
- **Absences:** No store logo, real product catalog photos, or customer testimonials exist in `web_app` yet; future work must not fabricate them.

## Product Principles

1. **Inventory truth first:** Multi-unit pricing and stock counts must reflect real backend/POS state without misleading availability.
2. **Frictionless everyday shopping:** Browsing categories, choosing units, and checking out for pickup or delivery should be clear and fast for local shoppers.
3. **Consistent local language:** Use natural Bahasa Indonesia and `Rp` (IDR) formatting across all customer-facing copy.
4. **No fabricated proof or policies:** Represent only confirmed store capabilities, assets, and fulfillment options.
5. **Private by default:** A customer's personal data (name, phone number, addresses, orders) is accessible only to its owner and the store admin. Access control is enforced in `backend_api`, never only in the web interface.
6. **Server is the source of truth for money:** Prices, stock, shipping fees, and totals are always recalculated by `backend_api` when an order is created; values shown in the browser are estimates for display.
