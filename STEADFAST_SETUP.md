# Steadfast courier integration

Admins book parcels from **Admin -> Orders -> (open an order) -> Courier (Steadfast)**.
Customers see the courier status and tracking link on **/track-order**.

## 1. Settings (Cloudflare Pages -> Settings -> Variables and Secrets; locally `.dev.vars`)

| Variable | Where to get it | Type |
|---|---|---|
| `STEADFAST_API_KEY`, `STEADFAST_SECRET_KEY` | Steadfast panel -> API keys | **Secret** |
| `STEADFAST_BASE_URL` | optional; defaults to `https://portal.packzy.com/api/v1` | variable |

Never prefix these with `NEXT_PUBLIC_`. See DEPLOY.md for the full deployment.

## 1b. Verify the keys WITHOUT booking anything
Steadfast has **no sandbox** — every `create_order` creates a real parcel. So first open
**Admin -> Orders -> Test Steadfast connection**. It calls `/ping` and `/get_balance` and books nothing.
For the first real booking, use a genuine order, or a test order you cancel in the Steadfast panel afterwards.

## 2. How it works
All of these live in `functions/api/steadfast/` (Cloudflare Pages Functions) and need the admin session.
- `POST /api/steadfast/book` — locks the order (atomic database update, so a double-click can't book twice), sends
  `create_order`, saves consignment ID / tracking code / link / status on the order, and moves it to **Shipped**.
- `POST /api/steadfast/sync` — pulls the current status. Only a confirmed **delivered** / **cancelled** changes the order's
  own status; anything ending in `_approval_pending` is shown as "not yet confirmed".
- `POST /api/steadfast/check` — ping + balance, books nothing.
- `GET /api/track?orderNumber=` — public; returns status + courier tracking only, never name/phone/address/payment.

COD rule: Cash-on-Delivery orders send the order total; bKash / Nagad / bank-transfer orders send `0`. You can edit the
amount in the booking form first. Prices are computed on the server when the order is placed, so the total can't be tampered with.

## 3. Troubleshooting
- **"Steadfast rejected the API keys"** — fix the keys; do NOT keep retrying (10 rejected calls in 5 minutes lock the
  account out for 60 minutes). The server pauses Steadfast calls for 10 minutes after 3 rejections; redeploy after fixing the secrets.
- **Timeout while booking** — check the Steadfast dashboard for the invoice (= order number). Retrying is safe: duplicate invoices are refused.
- **"Phone must be 11 digits starting with 01"** — correct it in the booking form.
- **Not yet wired: Steadfast webhooks** (automatic status pushes). Until then use **Sync status**.
