# RAINY STUDIO · agent.rainy.studio

Mongolian product storefront for **RAINYDIVE v2.1.0** and **RAINY LENS v1.0.0**.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Three.js / React Three Fiber WebGL scene
- Lenis smooth scroll

## Develop

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## QPay

Demo checkout works with no merchant credentials. To use live QPay, copy `.env.example` to `.env.local` and set:

- `QPAY_USERNAME`
- `QPAY_PASSWORD`
- `QPAY_INVOICE_CODE`
- `QPAY_CALLBACK_URL`

API routes:

- `POST /api/qpay/invoice`
- `POST /api/qpay/check`
- `GET|POST /api/qpay/webhook`

## License notices

RAINY LENS Apache-2.0 notices: `/license-notices`.
