# RAINY STUDIO · agent.rainy.studio

Mongolian product storefront for **RAINYDIVE v2.1.0** and **RAINY LENS v1.0.0**.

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

### QPay environment variables

Demo checkout works with no merchant credentials. For live QPay, add these as Worker secrets/variables (**Settings → Variables and Secrets**, or `npx wrangler secret put <NAME>`), and for local dev in `.env.local` (see `.env.example`):

- `QPAY_USERNAME`
- `QPAY_PASSWORD`
- `QPAY_INVOICE_CODE`
- `QPAY_CALLBACK_URL` (e.g. `https://agent.rainy.studio/api/qpay/webhook`)

API routes:

- `POST /api/qpay/invoice`
- `POST /api/qpay/check`
- `GET|POST /api/qpay/webhook`

> Note: `cacheComponents` / `partialPrefetching` are disabled in `next.config.ts` because Cache Components currently hang page rendering on the Cloudflare Workers runtime.

## QPay

Demo checkout works with no merchant credentials. To use live QPay, copy `.env.example` to `.env.local` and set the variables listed above.

## License notices

RAINY LENS Apache-2.0 notices: `/license-notices`.
