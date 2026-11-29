# Purebreed

Purebreed is a bilingual (English and বাংলা) online storefront and administration system for spices, oils, pastes, marinades, and other food products.

## Production deployment

- **Live website:** https://purebreed.pages.dev
- **Source repository:** https://github.com/redwannicee/Purebreed
- **Hosting and backend:** Cloudflare Pages and Pages Functions
- **Database:** Cloudflare D1 (`purebreed-db`)
- **Deployment branch:** `cloudflare-migration`
- **Courier integration:** Steadfast

## Technology

- Next.js with static export
- React
- Tailwind CSS
- Cloudflare Pages Functions
- Cloudflare D1 (SQLite)
- Wrangler CLI
- Steadfast API

## Main features

### Storefront
- English and Bangla product information
- Product catalogue, categories, search, and product pages
- Shopping cart and wishlist
- Guest checkout with the payment methods configured by the application, with coupon codes and live price/stock checks
- Order tracking

### Administration
- Admin login and session management
- Product creation, editing, publishing, and deletion
- Order management
- Steadfast parcel booking and delivery-status synchronization
- Coupon code management (percentage or fixed, minimum order, usage limit, date range)
- Wholesale request management

### Backend
- Server-side product and order APIs
- Server-side price calculation
- Admin-protected management endpoints
- Rate limiting for selected endpoints
- D1-backed product, order, and wholesale data

## Repository structure

```text
.
├── functions/             # Cloudflare Pages Functions API routes
├── functions-lib/         # Shared backend helpers
├── migrations/            # D1 SQL schema (0001 base, 0002 coupons + stock) and local-only sample data
├── public/                # Static public assets
├── src/                   # Next.js application
├── .dev.vars.example      # Local-only environment-variable template
├── wrangler.local.toml    # Local Wrangler/D1 configuration
├── DATABASE.md            # Database schema and backup notes
├── DEPLOY.md              # Deployment instructions
├── STEADFAST_SETUP.md     # Steadfast integration instructions
├── next.config.mjs
└── package.json
```

## Local development

Requirements:
- Node.js 22
- npm
- Git

Install dependencies:

```bash
npm install
```

Create local development variables:

```bash
copy .dev.vars.example .dev.vars
```

Edit `.dev.vars` and provide local values for the variables required by the application. Never commit `.dev.vars`.

Initialize the local D1 database:

```bash
npm run db:local
```

Optional: insert sample products into the **local database only**:

```bash
npm run db:seed:local
```

Build and run the application with the Pages Functions backend:

```bash
npm run preview
```

The local preview is normally available at:

```text
http://localhost:8788
```

Do not run the sample-data seed command against the production database.

The seed also adds two demo coupons for local testing: `WELCOME10` (10% off carts of ৳500+, max ৳100) and `TAKA50` (৳50 off, first 3 uses).

**Existing production database?** Apply `migrations/0002_coupons_and_inventory.sql` once before deploying this version — see DEPLOY.md.

## Cloudflare production configuration

The Cloudflare Pages project is named `purebreed`.

Configure the following in the Cloudflare Pages project settings. Production bindings and secrets are managed in the Cloudflare dashboard, not by committing secret values to this repository.

### D1 binding

| Binding name | D1 database |
|---|---|
| `DB` | `purebreed-db` |

### Environment variables and secrets

| Name | Type | Purpose |
|---|---|---|
| `NODE_VERSION` | Plain text | Build runtime; currently `22` |
| `ADMIN_EMAIL` | Plain text | Admin login email |
| `ADMIN_PASSWORD` | Secret | Admin login password |
| `SESSION_SECRET` | Secret | Signs admin sessions |
| `STEADFAST_API_KEY` | Secret | Steadfast API credential |
| `STEADFAST_SECRET_KEY` | Secret | Steadfast API credential |
| `STEADFAST_BASE_URL` | Plain text | `https://portal.packzy.com/api/v1` |

Never put passwords, API keys, session secrets, or `.dev.vars` contents in GitHub, source code, screenshots, or public documentation.

## Deployment workflow

Cloudflare Pages is connected to this GitHub repository and deploys from the `cloudflare-migration` branch.

For normal application changes:

```bash
git status
git add -A
git commit -m "Describe the change"
git push origin cloudflare-migration
```

Cloudflare Pages builds and deploys the pushed commit automatically.

Build settings:

- Build command: `npm run build`
- Build output directory: `out`
- Node version: `22`

Before changing deployment settings, confirm the Cloudflare Pages project is still configured to use the `cloudflare-migration` branch.

See [DEPLOY.md](DEPLOY.md) for the deployment and recovery procedure.

## Database

The D1 schema is maintained in:

```text
migrations/0001_init.sql
```

Database details, table information, and backup guidance are documented in [DATABASE.md](DATABASE.md).

Products are managed through the Purebreed admin dashboard and stored in the production D1 database. Do not run `migrations/seed_demo_products.sql` against production.

## Steadfast courier

Steadfast integration supports:
- Testing API connectivity and account balance
- Booking parcels for genuine customer orders
- Synchronizing parcel delivery status

**Important:** Steadfast does not provide a sandbox for parcel creation. Booking a parcel creates a real shipment. The connection test checks connectivity and credentials without booking a parcel.

See [STEADFAST_SETUP.md](STEADFAST_SETUP.md).

## Security and operations

- Keep production credentials in Cloudflare Secrets.
- Keep `.dev.vars`, `.env` files, and service credentials out of Git.
- Use the admin dashboard for product and order management.
- Back up the production D1 database regularly.
- Do not use sample seed data on production.
- Test changes in local preview or a preview deployment before releasing significant changes.
- Retain access to the GitHub repository and Cloudflare account used for deployment.

## Related documentation

- [Deployment guide](DEPLOY.md)
- [Database documentation](DATABASE.md)
- [Steadfast setup](STEADFAST_SETUP.md)
