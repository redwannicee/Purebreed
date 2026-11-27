# Database (Cloudflare D1)

Schema: `migrations/0001_init.sql`. Optional sample products: `migrations/seed_demo_products.sql`.

| Table | What it holds |
|---|---|
| `products` | catalogue. `is_active` hides a product, `is_rnd` puts it in the "Future / R&D" section, `discount_price` (if set) is what customers pay |
| `orders` | one row per order. `id` IS the order number (`PB-YYYYMMDD-NNNN`). `items` is a JSON snapshot of what was bought at the price paid. `courier_*` columns hold the Steadfast parcel |
| `wholesale_requests` | B2B quote requests from the Wholesale page |
| `rate_limits` | counters that stop login brute-forcing and order/wholesale spam (self-cleaning) |

Rules enforced by the server (`functions/`), not the browser:
- Prices, subtotal, delivery fee (৳80 home / ৳0 pickup) and total are computed from the `products` table at order time.
- Stock is checked when an order is placed (it is not auto-decremented; adjust stock in Admin -> Products).
- Every `/api/admin/*` and `/api/steadfast/*` route requires the admin session cookie.

## Backups
```
npx wrangler login
npx wrangler d1 export purebreed-db --remote --output=backup.sql
```
(Run it from a folder where wrangler can reach your Cloudflare account.) D1 also offers point-in-time restore in the dashboard; check the retention on your plan.

## Free-tier limits to keep in mind
D1 free plan: 5 GB storage, 5 million rows read/day, 100,000 rows written/day. Queries start failing once a daily limit is exceeded, so keep the indexes in the schema (they stop queries scanning whole tables).
