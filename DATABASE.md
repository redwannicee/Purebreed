# Database (Cloudflare D1)

Schema: `migrations/0001_init.sql`, then `migrations/0002_coupons_and_inventory.sql` (coupons + stock reservation). Optional sample products: `migrations/seed_demo_products.sql`.

| Table | What it holds |
|---|---|
| `products` | catalogue. `is_active` hides a product, `is_rnd` puts it in the "Future / R&D" section, `discount_price` (if set) is what customers pay |
| `orders` | one row per order. `id` IS the order number (`PB-YYYYMMDD-NNNN`). `items` is a JSON snapshot of what was bought at the price paid. `courier_*` columns hold the Steadfast parcel |
| `wholesale_requests` | B2B quote requests from the Wholesale page |
| `coupons` | discount codes the admin creates (Admin -> Coupons): `type` percent/fixed, `value`, optional `min_subtotal`, `max_discount` (percent cap), `usage_limit`/`used_count`, `starts_at`/`expires_at` (Bangladesh dates), `is_active` |
| `rate_limits` | counters that stop login brute-forcing and order/wholesale spam (self-cleaning) |

Rules enforced by the server (`functions/`), not the browser:
- Prices, subtotal, delivery fee (৳80 home / ৳0 pickup) and total are computed from the `products` table at order time.
- Stock is **taken when an order is placed** (one atomic update per product, so the last unit can only be sold once) and **handed back when the order is cancelled** (in Admin -> Orders, or when Steadfast confirms a cancellation). A cancelled order can't be reopened. `orders.stock_reserved` tracks whether an order's stock is currently held; orders placed before migration 0002 are left alone.
- Coupons are validated and priced on the server: percentage/fixed discount on the product subtotal only (never delivery), capped by `max_discount` and never more than the goods cost. The use is counted when the order is placed and returned if it is cancelled. Each order stores `coupon_code` and `discount`; `total = subtotal - discount + delivery_fee`.
- Phone numbers must be 11 digits starting with 01 (checked at checkout, stored in clean form).
- Every `/api/admin/*` and `/api/steadfast/*` route requires the admin session cookie.

## Backups
```
npx wrangler login
npx wrangler d1 export purebreed-db --remote --output=backup.sql
```
(Run it from a folder where wrangler can reach your Cloudflare account.) D1 also offers point-in-time restore in the dashboard; check the retention on your plan.

## Free-tier limits to keep in mind
D1 free plan: 5 GB storage, 5 million rows read/day, 100,000 rows written/day. Queries start failing once a daily limit is exceeded, so keep the indexes in the schema (they stop queries scanning whole tables).
