# Polaris license production

Separate from `polaris-license-test`. This Worker uses its own D1 database and its own signing secrets. It does not read the test database or test credentials.

`GET /health` returns `env: "production"`. `billingReady` is true only when the live Stripe key, webhook secret, both Price IDs, signing secrets, and email binding are all present. Health alone does not prove a completed purchase.

Checkout accepts only live Stripe sessions (`cs_live_`) and sends buyers back to `https://polaris-ai.work/checkout-return/`. The return path is fixed in the Worker. A client cannot supply another URL.

## Regional pricing

Cloudflare supplies the current network country in `request.cf.country`. Requests from mainland China (`CN`) receive a one-time CNY 42.00 price. Other and unknown countries receive USD 7.99. Language, billing address and client-supplied region fields do not select the price. The seven-day trial uses the same pricing. Each license allows three browser profiles.

- `GET /api/catalog` returns the regional plan with `id`, `amount`, `currency`, `billing` and `maxActivations`. The authenticated extension uses `GET /api/plans?installationId=...`.
- `POST /api/checkout/web-session` (website origin) and `POST /api/checkout/session` (installation token) require `planId`, `expectedAmount` and `expectedCurrency`. The Worker checks the network country again. A changed quote returns HTTP 409 before creating a purchase. A successful response includes `checkoutUrl`, `purchaseId`, `claimToken`, `amount` and `currency`.
- Stripe Checkout charges the selected currency using automatic capture with adaptive pricing disabled. The production session keeps automatic tax and promotion codes disabled. The signed webhook retrieves the Stripe session and PaymentIntent and verifies paid status, succeeded status, amount and currency against the saved purchase. The website claims a confirmed license through `POST /api/web-purchases/claim` with `purchaseId` and `claimToken`.

## Deployment

1. Supply live one-time Price IDs in `wrangler.jsonc` for `STRIPE_PRICE_PRO_USD` (799 USD cents) and `STRIPE_PRICE_PRO_CNY` (4200 CNY fen). Both values are blank until configured. Keep the existing live signing, Stripe, email and D1 bindings. The existing purchase table stores the currency for each order.
2. Keep the signed webhook subscribed to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`, `charge.dispute.created` and `payment_intent.payment_failed`.
3. Verify quotes from mainland and international networks, an intervening network change, Stripe Checkout in each currency, and single-license delivery on repeated webhook events in test mode before rollout.

## Operator-issued licenses

`POST /api/admin/grant-license` with `Authorization: Bearer <ADMIN_TOKEN>` and `{ email }` issues one active license for that email (no Stripe purchase, amount 0) and sends it through the normal delivery queue immediately. A repeat call for the same email returns `existing: true` and re-sends the same key, at most once an hour. Without an `ADMIN_TOKEN` secret of at least 32 characters the route returns `401`.

```sh
pnpm license:grant buyer@example.com
```

The script reads the token from `POLARIS_ADMIN_TOKEN` or the ignored `workers/license-production/.admin-token`.

## Activation limit

A license counts its `active` rows in `polaris_billing_activations` (one per `installation_hash`). Migration `0002_activation_limit.sql` adds triggers that abort an insert, or an update back to `active`, when the license already holds 3 active rows. The check is part of the write, so concurrent redeem and claim requests cannot exceed it. An installation that is already active reuses its row and succeeds even when the license is full.

- `POST /api/licenses/redeem` and `POST /api/licenses/claim` accept an optional `client: { browser, os }` label (letters, digits, space, `._-`, at most 32 characters; anything else is stored as null). Success adds `activationId` and `activations` to the response.
- A full license returns `409 { error: "activation_limit_reached", limit: 3, activations: [{ id, browser, os, activatedAt, lastSeenAt }] }`. Anyone with the license key can see this list.
- `POST /api/licenses/release` with `X-Installation-Token` and `{ installationId, activationId, licenseKey }` or `{ installationId, activationId, purchaseId, claimToken }` frees that slot. A replay returns `released: false` and frees nothing else.
- `POST /api/licenses/deactivate` with `{ activationToken, activationId }` removes another browser of the same license; without `activationId` it deactivates the caller, as before.
- A released row keeps its credential hash and bumps its generation, so `validate` returns `{ valid: false, reason: "deactivated" }` and the old credential cannot be renewed. `validate` success includes `activationId` and `activations`. Offline grace still applies until the next validation.

Apply the migration before deploying the Worker:

```sh
pnpm wrangler d1 migrations apply polaris-license-production --remote --config workers/license-production/wrangler.jsonc
```
