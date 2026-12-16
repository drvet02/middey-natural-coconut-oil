# MIDDEY Natural Coconut Oil website

MIDDEY is a Next.js App Router store. The storefront, order desk, payment-return page, and customer policies use native React components, and checkout runs through Node.js route handlers.

## Current features

- Responsive homepage based on the approved sketch
- Shop section for cold-pressed and hot-pressed coconut oil
- Clickable product preview dialogs
- A persistent basket with size options
- Server-validated checkout with immediate Paystack payment
- Shipbubble live delivery options and shipment booking/tracking
- Private order desk for paid order and dispatch updates
- Customer/admin order, payment, and shipping emails
- About, FAQ, contact, and footer sections
- Separate delivery, returns, privacy, and terms page
- Small-screen navigation menu

Product photography, extraction details, and package weights/dimensions should be confirmed before launch. Current prices can be changed in `lib/catalog-data.js`, which is shared by the storefront and server checkout. Prices for 50L and larger currently extend the 25L rate per litre and are provisional. Live courier availability, fees, and timing depend on the destination and parcel. The official contact email is avosegamumausi@gmail.com.

## Project layout

- `app/` contains the Next.js pages and API route handlers.
- `app/storefront/` contains the React storefront and its interactive components.
- `app/admin/`, `app/payment-return/`, and `app/policies/` contain the native React pages for order management, payment confirmation, and customer policies.
- `lib/catalog-data.js` is the shared product, price, and shipping data source.
- `lib/` and `legacy-api/` contain server-side checkout, payment, shipping, email, and order logic.
- `supabase/migrations/` contains the database setup scripts.

Edit storefront components in `app/storefront/`, the remaining pages under their matching `app/` route folders, and shared product data in `lib/catalog-data.js`.

The real order flow will accept orders only after Supabase, Shipbubble, Paystack, and email are configured. Email notifications support SMTP; Resend is optional. See [ORDER_SYSTEM_SETUP.md](ORDER_SYSTEM_SETUP.md) and [LOCAL_TESTING.md](LOCAL_TESTING.md) for setup and test steps.

To start the app locally in PowerShell, run `npm.cmd install` once, then `npm.cmd run dev`, and open `http://localhost:3000`. Vercel CLI is not needed for local development.

For Vercel, connect this project and deploy the Next.js app. For a Node.js VPS, run `npm ci`, `npm run build`, then `npm run start`; configure the same server-only environment variables on the host.
