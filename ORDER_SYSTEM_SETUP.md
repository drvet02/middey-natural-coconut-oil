# MIDDEY order system setup

The custom coded storefront now supports immediate checkout. The customer chooses a product, enters a Nigerian delivery address, sees live courier options and prices, selects one, and pays the combined product and delivery total through Paystack.

## Customer and fulfilment flow

1. The browser sends the cart and delivery details to `/api/shipping-rates`.
2. The server validates the address with Shipbubble, estimates parcel details from `lib/catalog-data.js`, and requests current courier rates from the Badagry pickup point.
3. The customer selects an available pickup or courier-station drop-off option. If Shipbubble returns no rate for that route or parcel, checkout stops before payment and asks the customer to contact MIDDEY.
4. `/api/orders` recalculates every product price on the server, checks that the selected delivery quote still matches the address and basket, saves the order in Supabase, and immediately opens a Paystack checkout for the full total.
5. Paystack's webhook and the return page independently verify the transaction. A verified payment sends the customer and admin a payment email.
6. After payment, the server books the selected courier with Shipbubble and saves the tracking link and reference. MIDDEY can review orders, retry a booking the provider definitively rejected, and update dispatch/delivery status in `/admin`. If Shipbubble's response is uncertain, the order desk asks MIDDEY to check Shipbubble before retrying to avoid creating a duplicate label.

No payment is taken if there is no live delivery quote. Couriers and routes depend on the current provider response. A drop-off option means MIDDEY must take the parcel to the named station. An online rate is based on the weight and dimensions supplied, so replace the provisional estimates with actual filled-container measurements before launch. Large-format prices are provisional and can be changed.

## Accounts and configuration

You do not need to send credentials in chat. Add secrets to Vercel Project Settings, a private VPS environment file, or local `.env.local`. Never place them in browser JavaScript or commit them.

1. **Supabase:** create a project. Run both SQL files, in order, in its SQL Editor:
   - [`supabase/migrations/202612130001_orders.sql`](supabase/migrations/202612130001_orders.sql)
   - [`supabase/migrations/202612140001_instant_checkout.sql`](supabase/migrations/202612140001_instant_checkout.sql)
   Set `SUPABASE_URL` and the server-only `SUPABASE_SECRET_KEY`.
2. **Shipbubble:** create a Nigerian account, enable API access, and generate a test API key using [Shipbubble's setup guide](https://docs.shipbubble.com/get-started). Register MIDDEY's Badagry dispatch address in the account and set its address code as `SHIPBUBBLE_SENDER_ADDRESS_CODE`. Use the sandbox key for local and preview testing; keep the key server-side. The code looks up `Groceries` or `Food` unless `SHIPBUBBLE_PACKAGE_CATEGORY_ID` is set; category names and IDs can vary by account, so verify the live account's category before launch. Shipbubble includes 50 free address validations, then charges ₦5 per successful validation; see its [address API guide](https://docs.shipbubble.com/api-reference/addresses). Before production, make sure the account is verified and ready to book shipments; successful label creation uses the Shipbubble shipping wallet.
3. **Paystack:** start in test mode. Set `PAYSTACK_SECRET_KEY` and the test-mode `PAYSTACK_WEBHOOK_SECRET` (`whsec_...`). Add test credentials to Vercel Preview and live credentials to Production separately, or use the equivalent environment variables on your VPS. After deploying, register `SITE_URL/api/paystack-webhook` in the corresponding Paystack mode and follow the current [webhook signing guide](https://paystack.com/docs/payments/webhooks/).
4. **Email via SMTP:** set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM_EMAIL` using the credentials from your email provider. Use port 587 with STARTTLS (`SMTP_SECURE=false`, `SMTP_REQUIRE_TLS=true`) or port 465 with TLS (`SMTP_SECURE=true`). Keep `ADMIN_EMAIL` set to the mailbox that receives order alerts (currently `avosegamumausi@gmail.com`); `SMTP_REPLY_TO` is optional. SMTP takes priority if configured. Resend variables are optional fallback only. Nodemailer sends over SMTP; Vercel blocks port 25, so use 465 or 587, and the functions wait for the send to finish. See [Nodemailer SMTP settings](https://nodemailer.com/smtp.html) and [Vercel's SMTP guidance](https://vercel.com/kb/guide/serverless-functions-and-smtp).
5. **Admin access:** set `ADMIN_TOKEN` to a random secret of at least 32 characters. Enter it only at `/admin`; the page keeps it in memory and does not save it.
6. **Site URL:** use `http://localhost:3000` locally and the deployed HTTPS URL in each hosted environment. It is used for Paystack's return page and same-origin protection.

The variable names are listed in [`.env.example`](.env.example). The pickup origin is currently intended to be Badagry, Lagos; Shipbubble will need the actual registered address and address code before it can return correct rates.

## Prices and parcel estimates

The storefront and server share [`lib/catalog-data.js`](lib/catalog-data.js). Update the Naira values there so the displayed and server-calculated prices stay aligned. The 50 L, 100 L, and larger prices currently extend the existing 25 L per-litre prices linearly; they are provisional and have no bulk discount.

The package weights and dimensions in `lib/catalog-data.js` are provisional estimates for standard kegs. Measure each filled package (including the container) and adjust these profiles before using live rates. Incorrect package data can cause a carrier to change the shipping charge after collection.

The checkout uses Shipbubble's `rate_card_amount` as the delivery fee shown to the customer. Its documentation notes that this can differ from the amount charged to a connected courier account, so review the difference in Shipbubble before relying on a rate as a pass-through cost. Rate tokens expire after seven days and requests after 6 p.m. Lagos time are scheduled for the following day; see the [rate API guide](https://docs.shipbubble.com/api-reference/rates/request-shipping-rates).

## Local checkout

Follow [the local testing guide](LOCAL_TESTING.md). It covers running the Next.js app locally, using development Supabase, Paystack test mode and Shipbubble sandbox, then checking a test payment and shipment booking.

## Deployment sequence

1. Deploy this Next.js project to Vercel, or copy it to a Node.js VPS.
2. Add the variables from `.env.example` to the host. Use a Shipbubble sandbox key and Paystack test key for Vercel Preview or VPS staging.
3. For Vercel, deploy to get the HTTPS `*.vercel.app` URL, set it as `SITE_URL`, and redeploy. On a VPS, set `SITE_URL` to its HTTPS domain and start the app with `npm run build` then `npm run start`.
4. Register the Paystack webhook at `SITE_URL/api/paystack-webhook`.
5. Place a test order on the Preview URL. Confirm live rate choices appear, the selected total matches the Paystack amount, payment becomes paid, a courier booking is recorded, and the customer/admin emails are delivered.
6. Confirm the actual Badagry pickup address and filled-package weights/dimensions. Switch to production credentials only after those checks and the Shipbubble wallet are ready.

Until the database migration and provider settings are configured, the checkout APIs will return a setup message and will not accept payment.
