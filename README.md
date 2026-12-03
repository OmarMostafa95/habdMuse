# Nile Roast — Specialty Coffee Shop

A complete store I built for Omar: **HTML / CSS / JS frontend only**, **Go backend for everything else**, a demo payment gateway, and an admin dashboard for orders + customers.

No product, price, order or customer data lives in the frontend — it all comes from `GET /api/*`. The cart in the browser only stores product IDs + quantities; the Go server recalculates every total and checks stock.

## Run it locally

```bash
cd backend
go run .
# open http://localhost:8080/
# dashboard: http://localhost:8080/dashboard.html  (admin key: admin123)
```

Env vars: `PORT` (default 8080), `ADMIN_KEY` (default `admin123` — change it), `DATA_DIR`, `FRONTEND_DIR`, `PAYMENT_GATEWAY`.

Data is stored in `data/store.json` (seeded with 8 coffees on first run).

## API

| Method | Route | Auth | What it does |
|---|---|---|---|
| GET | `/api/health` | — | Health check |
| GET | `/api/products` | — | All products, live prices/stock |
| POST | `/api/orders` | — | Create order (server prices it, free delivery over EGP 600) |
| GET | `/api/orders` | Admin | All orders, newest first |
| PATCH | `/api/orders/{id}` | Admin | Change status: pending / confirmed / preparing / shipped / delivered / cancelled |
| GET | `/api/customers` | Admin | Customers with order count + total spent |
| GET | `/api/stats` | Admin | Revenue, orders, customers |
| POST | `/api/payments/create` | — | Create a payment intent |
| POST | `/api/payments/confirm` | — | Confirm payment |

Admin auth: header `X-Admin-Key: <ADMIN_KEY>` or `?key=<ADMIN_KEY>`.

## Payment gateway

Demo mode is a Stripe-shaped gateway — no real money moves:

- Test card that succeeds: **4242 4242 4242 4242**, any future expiry, any CVC
- Any other 16-digit card is declined, exactly like a real gateway would
- Card numbers are never stored — only the payment-intent ID is kept on the order

To go live with Stripe: set `STRIPE_SECRET_KEY` and replace the demo confirm step in `backend/main.go` (`/api/payments/confirm`) with a real `stripe.PaymentIntentConfirm` call. The frontend already uses the same create → confirm flow, so it needs no changes.

## Deploy for free

Go can't run as a static site, so the split is:

1. **Frontend → Cloudflare Pages (free)**
   ```bash
   npx wrangler pages deploy frontend --project-name nile-roast
   ```
   Config is in `wrangler.toml`. Set the Pages env var `API_URL` to your backend URL, or serve the frontend from the Go server as it does locally.

2. **Go backend → Render free tier (free)**
   - `render.yaml` is included — connect this repo in Render and it builds the Dockerfile.
   - Or any Docker host: `docker build -t nile-roast . && docker run -p 8080:8080 -e ADMIN_KEY=... nile-roast`

3. **Cloudflare-only alternative:** Cloudflare Workers don't run Go natively. If you want everything on Cloudflare, the backend would need to be rewritten as a Worker (TypeScript) — I can do that on request, but Render + Cloudflare Pages is the free, zero-rewrite path.

## Live demo in Muse

The same store is also available as a live demo app in your Muse Library (Nile Roast), with the shop + dashboard working there. That demo is hosted by Muse, not Cloudflare — I can't upload to *your* Cloudflare account without your Cloudflare login / API token. If you want me to do the Cloudflare Pages deploy for you, share access and I'll run it.
