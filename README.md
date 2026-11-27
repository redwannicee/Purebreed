# Purebreed

Bilingual (English / বাংলা) storefront and admin panel for Purebreed — spices, oils, pickles, pastes, marinades and healthy drinks.

- **Frontend:** Next.js (static export) + Tailwind CSS
- **Backend:** Cloudflare Pages Functions (`functions/`)
- **Database:** Cloudflare D1 (`migrations/`)
- **Courier:** Steadfast (book parcels, sync status, customer tracking)
- **Hosting:** Cloudflare Pages, free plan

## Docs
- **DEPLOY.md** — full step-by-step deployment (GitHub + Cloudflare, free)
- **DATABASE.md** — tables, rules enforced by the server, backups, free-tier limits
- **STEADFAST_SETUP.md** — courier integration

## Local development
```
npm install
cp .dev.vars.example .dev.vars   # then fill it in
npm run db:local && npm run db:seed:local
npm run preview                  # full stack on http://localhost:8788
```
`npm run dev` runs the storefront alone with demo products (no backend).

## Features
- Storefront: catalogue with categories, search, stock filter, product pages, cart, wishlist, guest checkout (COD / bKash / Nagad / bank transfer), order tracking.
- Admin (`/admin`): products (create / edit / publish / delete), orders (status, receipts, Steadfast booking), wholesale requests.
- Security: prices computed on the server, admin session in an HttpOnly cookie, login and order rate limits, courier endpoints admin-only.
