# Test MIDDEY locally

This site uses Next.js pages and Node.js route handlers in `app/api/`. Run the Next.js development server to test the storefront and checkout together; Vercel CLI is not needed locally.

## 1. Prepare test accounts

Use a development Supabase project so test orders stay separate from real orders. Run both migrations in order in that project's SQL Editor:

1. `supabase/migrations/202612130001_orders.sql`
2. `supabase/migrations/202612140001_instant_checkout.sql`

You will also need:

- Paystack test-mode secret and webhook signing secret.
- Shipbubble sandbox API key, with API access enabled.
- A Badagry test pickup address registered in Shipbubble, and its address code.
- A random admin token at least 32 characters long.
- SMTP credentials and a mailbox you control if you want to check outgoing emails. Use your own test inbox, because SMTP sends real messages.

Shipbubble needs an actual registered pickup address. “Badagry, Lagos” alone is not enough for rates; register the full dispatch address and use the address code it provides. Keep all API keys private and use sandbox/test credentials only.

## 2. Create local environment settings

In PowerShell, from the project folder:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Set the values for your development accounts:

```dotenv
SITE_URL=http://localhost:3000
SUPABASE_URL=https://YOUR-DEV-PROJECT.supabase.co
SUPABASE_SECRET_KEY=YOUR_DEV_SUPABASE_SECRET_KEY
PAYSTACK_SECRET_KEY=sk_test_YOUR_TEST_KEY
PAYSTACK_WEBHOOK_SECRET=YOUR_TEST_WEBHOOK_SECRET
SHIPBUBBLE_API_KEY=sb_sandbox_YOUR_TEST_KEY
SHIPBUBBLE_SENDER_ADDRESS_CODE=YOUR_REGISTERED_BADAGRY_ADDRESS_CODE
SMTP_HOST=YOUR_PROVIDER_SMTP_HOST
SMTP_PORT=587
SMTP_SECURE=false
SMTP_REQUIRE_TLS=true
SMTP_USER=YOUR_PROVIDER_USERNAME
SMTP_PASS=YOUR_PROVIDER_SMTP_PASSWORD
SMTP_FROM_EMAIL="MIDDEY Orders <YOUR_SENDER_ADDRESS>"
SMTP_REPLY_TO=avosegamumausi@gmail.com
ADMIN_EMAIL=YOUR_TEST_INBOX
ADMIN_TOKEN=YOUR_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
```

If you omit `SHIPBUBBLE_PACKAGE_CATEGORY_ID`, the API looks for a `Groceries` or `Food` category. If using Gmail, use `smtp.gmail.com`, port `587`, `SMTP_SECURE=false`, and a Google App Password instead of your normal account password; Google requires 2-Step Verification for App Passwords. See [Gmail's SMTP settings](https://support.google.com/mail/answer/7104828?hl=en-GB).

SMTP settings are primary; Resend is optional. Keep `.env.local` private: it is ignored by Git, so do not paste its contents into chat or commit it.

## Register the pickup address once

The sender code in `.env` must come from a validated dispatch address, not the example value. With your Shipbubble sandbox key in `.env`, run this in a second PowerShell window from the project folder (or stop the dev server with Ctrl+C first):

```powershell
npm.cmd run shipbubble:sender
```

Enter MIDDEY's actual pickup contact and full Badagry street address. The helper asks before sending the details to Shipbubble, then saves the returned address code in `.env`. It does not display or send your API key anywhere except to Shipbubble's API. Shipbubble includes 50 free address validations; successful validations after that cost ₦5 each. Use the address code for the same Shipbubble mode as the key in `.env`.

## 3. Start the local server

From the project folder, install the dependencies once, then start the Next.js development server. This runs the pages and API routes directly; Vercel CLI is not required:

```powershell
npm.cmd install
npm.cmd run dev
```

Keep the terminal open and visit [http://localhost:3000](http://localhost:3000). To test on a phone or another device on the same Wi-Fi, use the computer's LAN address, such as `http://192.168.1.83:3000`. The configured `allowedDevOrigins` entry in `next.config.mjs` must match that address; update it if the computer's LAN IP changes. In development, checkout APIs and the Paystack return URL use the same local origin you opened. The localhost and LAN address have separate browser storage, so each has its own basket. If port 3000 is occupied, run `npm.cmd run dev -- -p 3001` and update `SITE_URL` to `http://localhost:3001` in `.env.local`.

## 4. Walk through checkout

1. Add a product and size to the bag, then continue to checkout.
2. Enter test contact details and a real format Nigerian delivery address that Shipbubble can validate. Use your own test inbox and phone.
3. Click **Show delivery options**. Confirm the returned couriers, pickup/drop-off method, delivery estimates, and fees.
4. Select an option. Check the products, delivery fee, and total, then click **Pay securely with Paystack**.
5. Complete a Paystack test payment using the current test instructions in [Paystack's test payments guide](https://paystack.com/docs/payments/test-payments/).
6. Confirm the return page reports payment, the development Supabase order is paid, the shipment is booked in Shipbubble sandbox if that feature is available there, and the order desk at `/admin` shows the selected courier/tracking details.
7. Confirm test emails arrive in your test inbox. SMTP errors appear in the terminal running `npm.cmd run dev`. In the order desk, update dispatch and delivery status if you want to check those notifications.

The site must not open Paystack if Shipbubble returns no available rate. If a quote is missing, try a more precise address or smaller test parcel. The package weights and dimensions are estimates; test results are only meaningful after replacing them with measurements of MIDDEY's actual filled containers.

## 5. Check failure and safety cases

- Leave a required customer field empty; delivery lookup should be blocked.
- Use an unrecognizable address or a route with no available courier; checkout should stop before payment.
- Change the address or basket after rates appear; the old rates should clear and need recalculation.
- Check that the customer total uses the selected delivery fee and the server recalculates product prices.
- Submit checkout twice quickly; it should reuse the pending Paystack link instead of making a second order.
- Open `/admin` with a wrong token; the order list should be denied.
- Try a declined Paystack test payment; the order should remain unpaid.
- If a paid order fails to book with Shipbubble, confirm the order desk shows the failure and exposes **Retry courier booking**.

Paystack cannot call a webhook on `localhost`. The payment return page also verifies the reference directly, so it can confirm a test payment without a public webhook. To test webhook delivery too, expose port 3000 through a secure tunnel and point the Paystack **test** webhook to `https://YOUR-TUNNEL/api/paystack-webhook`.

Before launch, repeat the process on a Vercel Preview deployment using test credentials. Confirm the actual Badagry pickup address, all package measurements, Shipbubble courier booking, and wallet readiness before switching to production credentials.
