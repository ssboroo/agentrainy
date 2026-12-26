# RAINY STUDIO · agent.rainy.studio

Mongolian product storefront for **RAINYDIVE** and **RAINY LENS**. [Download resolution](lib/github-releases.ts) selects release assets at runtime. [Download Rainydive for Windows x64](https://agent.rainy.studio/api/download?product=rainydive) streams the latest stable setup EXE from the same domain. The app uses the last known installer or the verified v2.4.0 EXE if GitHub metadata is unavailable. The separate Lens download retains its existing behavior.

Use `/api/download?product=rainydive&meta=1` to inspect the release without downloading it. Run `node --test tests/dive-download.mjs` with Node 24 to test the download logic offline.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Three.js / React Three Fiber WebGL scene
- Native browser scrolling
- Cloudflare Workers via [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare)

## Develop

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Cloudflare Workers

Worker name: `agent-rainy-studio` (see `wrangler.jsonc`).

### Cloudflare dashboard (Git connect)

In **Workers & Pages → Create → Import a repository**, select `ssboroo/agentrainy` and set:

| Setting | Value |
| --- | --- |
| Build command | `npm run cf:build` |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |

Cloudflare installs dependencies with `npm ci` automatically. Use Node.js 20 or newer.

### Local / CLI

```bash
npm install
npm run cf:preview   # build + run locally in the Workers runtime
npm run cf:deploy    # build + deploy (same as `npm run deploy`)
```

`npm run cf:deploy` needs a logged-in Wrangler (`npx wrangler login`) or `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`.

### Custom domain

In the Cloudflare dashboard open the `agent-rainy-studio` Worker → **Settings → Domains & Routes → Add → Custom domain** and enter `agent.rainy.studio` (the `rainy.studio` zone must be on the same Cloudflare account).

### QPay and license delivery

Set Worker secrets QPAY_USERNAME, QPAY_PASSWORD and QPAY_INVOICE_CODE
for the approved merchant on agent-rainy-studio. The license service uses
the existing ADMIN_API_KEY. QPAY_CALLBACK_URL defaults to
https://agent.rainy.studio/api/qpay/webhook. Keep credentials out of git.
Deploy worker.mjs with the ORDERS binding and the checkout-v1 migration.
When required settings are missing checkout stays disabled.

Only the individual Lens and Dive plans are sold through this workflow.
The server selects the price. The webhook and browser both trigger a server
check of the stored QPay invoice. Only matching PAID/MNT transactions are
eligible. Each order is serialized and persisted in a Durable Object.
The browser retains its receipt in session storage for the current tab.
The key appears in checkout. No email delivery is configured.

An interrupted issuance is reconciled against the issuer's latest 200 records
using QPay/<order UUID> in notes. Never manually issue a replacement before
checking payment and the license database. An unresolved order requires
operator review. Automatic background checks run for 24 hours. Callbacks
and manual checks still work afterwards.

Run the isolated payment tests with simulated upstream services:

```bash
npm run cf:build
npx wrangler deploy --dry-run --outdir .wrangler/test
node tests/payment.mjs
```

## License notices

RAINY LENS Apache-2.0 notices: `/license-notices`.

## License administration at /admin

The [admin service](lib/license-admin.ts) loads license records for both products using the server credential. The dashboard supports search and shows expiry, device counts and revocation status. A failed inventory request does not establish that a customer has no license.

The storefront supports a dashboard redirect, the production Worker and a custom adapter. Configure the Cloudflare Worker
`agent-rainy-studio` and deploy the settings to production.

1. To use the existing protected dashboard, set `LICENSE_ADMIN_URL` to its
   full HTTPS URL. This takes precedence. Use a trusted dashboard with its own
   access control. Never include credentials or a URL that redirects back here.
2. The production form uses the existing `ADMIN_PASSWORD` and `ADMIN_API_KEY`
   secrets on agent-rainy-studio. Only the server sends the key, via X-Admin-Key
   to rainydive-license-api.ssboroostore.workers.dev/v1/admin/licenses.
   It requests one device and a calendar period converted to days in UTC.
   The key and expiry come from the nested license object. Check the D1
   licenses table before retrying a timed-out request.
3. For an alternative deployment without those secrets, configure `LICENSE_ISSUE_URL` with an HTTPS issuance
   endpoint and two distinct Worker secrets. `LICENSE_ISSUE_TOKEN` is used only
   by the server. `LICENSE_ADMIN_TOKEN` is a random operator credential of at
   least 32 characters (generate with `openssl rand -hex 32`). Do not use a
   public environment variable for either secret.

The custom adapter alone requires the following contract. Check the issuer's
implementation before enabling it. The current desktop app's activation
endpoint is not an issuance endpoint.

- POST JSON with `customer_name`, `product` (rainy-lens or rainydive), and
  `plan` (1m, 6m or 1y). Headers include bearer authorization and
  `Idempotency-Key` (UUID). The issuer must enforce authorization, validate
  products and periods, persist the license and deduplicate retries.
- Only return a 2xx response with `{"ok":true,"license_key":"RAINY-XXXX-XXXX-XXXX"}`
  after registration. Test activation using a staging issuer and client first.
- When unconfigured the page disables submission and the API returns 503.
  No local license is synthesized. The admin self-check issues one short-lived test record per product, verifies signed activation and removes only the tagged test records.
