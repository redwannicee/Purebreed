# Purebreed — Cloudflare Pages Deployment Guide

This guide documents the current Purebreed Cloudflare deployment. It is written for the existing GitHub repository and Cloudflare Pages project.

## 1. Current production architecture

| Component | Current configuration |
|---|---|
| GitHub repository | `redwannicee/Purebreed` |
| Deployment branch | `cloudflare-migration` |
| Cloudflare Pages project | `purebreed` |
| Production URL | https://purebreed.pages.dev |
| Build command | `npm run build` |
| Build output directory | `out` |
| Backend | Cloudflare Pages Functions in `functions/` |
| Database | Cloudflare D1 database `purebreed-db` |
| D1 binding | `DB` |
| Courier | Steadfast |

The Next.js application is statically exported to `out/`. Cloudflare Pages serves those static files and runs the API handlers in `functions/` as Pages Functions.

## 2. Requirements for local development

Install:
- Node.js 22
- npm
- Git
- Wrangler (included in the project dependencies)

Clone the repository if setting up a new development computer:

```bash
git clone https://github.com/redwannicee/Purebreed.git
cd Purebreed
git checkout cloudflare-migration
npm install
```

Do not delete the `.git` directory or replace the contents of an existing working clone as part of routine setup.

## 3. Local environment variables

Create a local variables file:

```cmd
copy .dev.vars.example .dev.vars
```

Edit `.dev.vars` and set the local values needed by the application. Do not commit this file.

Generate a strong local session secret with Node.js:

```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Local variables are for local development only. Production values are configured in the Cloudflare dashboard.

## 4. D1 database

The production D1 database already used by Purebreed is:

- Name: `purebreed-db`
- Binding name: `DB`

The schema is maintained in:

```text
migrations/0001_init.sql
```

### Applying migration 0002 (coupons + stock reservation) to production

Run `migrations/0002_coupons_and_inventory.sql` **once** on the production database **before** deploying this version
(the new order code reads and writes the new columns, so orders fail until it is applied):

1. Back up first: `npx wrangler d1 export purebreed-db --remote --output=backup.sql`
2. Cloudflare dashboard -> Workers & Pages -> D1 -> `purebreed-db` -> Console -> paste the file's contents and run.
   Or: `npx wrangler d1 execute purebreed-db --remote --file=migrations/0002_coupons_and_inventory.sql`
3. It is not repeatable: running it twice fails on the `ALTER TABLE` lines (nothing is harmed - just don't re-run it).

Do not create a second production database or rerun the initial schema against an existing database without first checking its current tables and migration state.

The local database can be initialized with:

```cmd
npm run db:local
```

Optional sample data is for the local database only:

```cmd
npm run db:seed:local
```

**Never run the sample-data seed against production.** Production products are managed through the admin dashboard.

For database backups and schema details, see `DATABASE.md`.

## 5. Cloudflare Pages project settings

Open the Cloudflare dashboard and select:

**Workers & Pages → purebreed**

Confirm the Git integration uses:

- Repository: `redwannicee/Purebreed`
- Production branch: `cloudflare-migration`

Build configuration:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `out` |
| Node.js version | `22` |

The project already has a working production deployment. Do not create another Pages project just to follow this guide.

## 6. D1 binding

In the Pages project settings, open the bindings configuration and confirm:

| Setting | Value |
|---|---|
| Binding type | D1 database |
| Variable name | `DB` |
| Database | `purebreed-db` |

The binding name must be exactly `DB`, because the Pages Functions access the database through `env.DB`.

If a binding is changed, save the setting and redeploy so the deployment receives the updated configuration.

## 7. Production variables and secrets

In the Pages project settings, open the environment variables and secrets configuration. Confirm these values exist for the production deployment:

| Name | Type | Purpose |
|---|---|---|
| `NODE_VERSION` | Plain text | `22` |
| `ADMIN_EMAIL` | Plain text | Admin login email |
| `ADMIN_PASSWORD` | Secret | Admin login password |
| `SESSION_SECRET` | Secret | Session-signing secret |
| `STEADFAST_API_KEY` | Secret | Steadfast API key |
| `STEADFAST_SECRET_KEY` | Secret | Steadfast API secret |
| `STEADFAST_BASE_URL` | Plain text | `https://portal.packzy.com/api/v1` |

Do not paste secret values into GitHub, source files, documentation, or chat messages.

After changing production variables or secrets, trigger a new deployment so the new deployment uses the updated configuration.

## 8. Deploying code changes

The normal workflow is:

```cmd
git status
git add -A
git commit -m "Describe the change"
git push origin cloudflare-migration
```

Cloudflare Pages should automatically build and deploy commits pushed to the configured production branch.

Check the deployment in the Cloudflare Pages project. If an automatic deployment does not start, inspect the Git integration and deployment logs before retrying.

## 9. Local full-stack preview

Install dependencies:

```cmd
npm install
```

Create `.dev.vars` as described above.

Initialize the local D1 database:

```cmd
npm run db:local
```

Optionally add local sample products:

```cmd
npm run db:seed:local
```

Build and run the Pages preview:

```cmd
npm run preview
```

Open:

```text
http://localhost:8788
```

The `npm run dev` command runs the Next.js development server; use the Pages preview command when testing the Pages Functions and D1-backed API together.

## 10. Production verification checklist

After a deployment, check the following without creating unnecessary test orders or real courier shipments:

- [ ] `https://purebreed.pages.dev` loads.
- [ ] Product catalogue loads from the production API.
- [ ] Product images load.
- [ ] Admin login works.
- [ ] Admin product management opens.
- [ ] Existing products and prices are correct.
- [ ] Admin orders page opens.
- [ ] Admin -> Coupons opens (if it shows an error, migration 0002 has not been applied).
- [ ] Checkout: an in-stock product can be added; a coupon code applies a discount (test with a coupon, then cancel the test order so its stock returns).
- [ ] Steadfast connection test succeeds.

The Steadfast connection test checks API connectivity and balance. It does not book a parcel.

**Do not click Book Parcel for a dummy order.** Steadfast parcel creation is a real shipment, not a sandbox test.

Payment methods and payment verification should be tested separately before advertising them as fully automated.

## 11. Troubleshooting

| Symptom | What to check |
|---|---|
| Storefront loads but products do not | Confirm the production D1 binding is `DB` and the database has product records |
| API reports missing D1 binding | Confirm the Pages binding points to `purebreed-db`, then redeploy |
| Admin says login is not configured | Confirm `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` are configured for production, then redeploy |
| Admin login fails | Check the configured admin email and password; never share the password |
| Steadfast connection test fails | Check the three Steadfast settings and the Pages deployment; avoid repeated failed attempts |
| Build fails | Check the Cloudflare build log, Node version, and dependency installation |
| New commit does not deploy | Confirm the Pages Git integration and production branch are `cloudflare-migration` |

## 12. Production safety

- Do not delete the production Pages project or D1 database during routine code cleanup.
- Do not run local demo seed data against production.
- Back up D1 before schema changes or major data operations.
- Keep secrets in Cloudflare's secret settings.
- Do not commit `.dev.vars`, `.env`, private keys, or credential files.
- Keep the GitHub repository and its `cloudflare-migration` branch.
- Remember that Steadfast parcel booking creates a real shipment.

## Related documentation

- `README.md` — project overview and development quick start
- `DATABASE.md` — database schema and backup guidance
- `STEADFAST_SETUP.md` — Steadfast courier integration
