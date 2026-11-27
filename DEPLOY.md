# Deploy Purebreed — 100% Cloudflare free plan (+ GitHub)

**What runs where**
- **Site (storefront + admin panel):** static files built by `npm run build` into `out/`, served by **Cloudflare Pages**.
- **Backend:** `functions/` (**Pages Functions**) — products, orders, admin login, tracking, Steadfast courier.
- **Database:** **Cloudflare D1** (SQLite). Schema in `migrations/0001_init.sql`.
- **Admin login:** one account defined by secrets (`ADMIN_EMAIL`, `ADMIN_PASSWORD`); the session is a signed HttpOnly cookie.

You need: a GitHub account, a free Cloudflare account, a Steadfast merchant account, and Node.js 20+ and git on your computer.

---

## Phase 1 — Test on your computer (recommended)
```
npm install
cp .dev.vars.example .dev.vars     # fill ADMIN_EMAIL, ADMIN_PASSWORD, SESSION_SECRET (see below)
npm run db:local                   # creates the local database tables
npm run db:seed:local              # optional: 10 sample products
npm run preview                    # builds the site and serves it with the backend: http://localhost:8788
```
Generate a SESSION_SECRET: `openssl rand -hex 32` (or `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
Sign in at http://localhost:8788/admin/login.

`npm run dev` shows the storefront only (no backend, demo products). Use `npm run preview` to test everything.

## Phase 2 — GitHub
```
git clone https://github.com/redwannicee/Purebreed.git
cd Purebreed
```
Delete everything in the clone EXCEPT the hidden `.git` folder, then copy the contents of `Purebreed-main/` (from the zip) into it. Then:
```
git add -A
git status          # .dev.vars and .env.local must NOT be listed
git commit -m "Move to Cloudflare Pages + D1, add Steadfast courier"
git push
```

## Phase 3 — Create the database (D1)
1. https://dash.cloudflare.com -> sign up (free).
2. **Storage & databases -> D1 SQL database -> Create database** -> name `purebreed-db` -> Create.
3. Open the database -> **Console** tab -> paste the whole contents of `migrations/0001_init.sql` -> **Execute**.
   (If the console complains about multiple statements, run the `CREATE TABLE` / `CREATE INDEX` statements one at a time.)
4. Optional sample products: paste `migrations/seed_demo_products.sql` the same way. You can delete them later in Admin -> Products.

*CLI alternative:* put your database's real ID in `wrangler.local.toml` (temporarily), run `npx wrangler login`, then
`npx wrangler d1 execute purebreed-db --remote --config wrangler.local.toml --file=migrations/0001_init.sql`.

## Phase 4 — Steadfast key
Steadfast panel -> **API keys**. Create a fresh key (e.g. "Purebreed website") and **revoke any key you ever pasted into a chat or document**.
Steadfast has no sandbox: every parcel you book is real.

## Phase 5 — Cloudflare Pages
1. **Workers & Pages -> Create -> Pages -> Connect to Git** -> authorise GitHub -> choose the `Purebreed` repo.
2. Production branch `main`. Build settings:
   - Framework preset: **None** (or "Next.js (Static HTML Export)")
   - Build command: `npm run build`
   - Build output directory: `out`
3. Add these **Variables and Secrets** (Production) — use type **Secret** for the four marked:

   | Name | Value | Type |
   |---|---|---|
   | `NEXT_PUBLIC_SITE_URL` | `https://<project>.pages.dev` (your domain later) | plain |
   | `ADMIN_EMAIL` | your admin login email | plain |
   | `ADMIN_PASSWORD` | a long passphrase (16+ characters) | **Secret** |
   | `SESSION_SECRET` | 32+ random characters (`openssl rand -hex 32`) | **Secret** |
   | `STEADFAST_API_KEY` | from Phase 4 | **Secret** |
   | `STEADFAST_SECRET_KEY` | from Phase 4 | **Secret** |
   | `STEADFAST_BASE_URL` | optional, default `https://portal.packzy.com/api/v1` | plain |

   A `.node-version` file in the repo selects Node 22 automatically.
4. **Save and Deploy.** The first deploy will serve the static site; the backend needs the database binding (next step).

## Phase 6 — Connect the database to the site
Pages project -> **Settings -> Bindings** (or **Functions -> D1 database bindings**) -> **Add -> D1 database**:
- Variable name: **`DB`** (exactly)
- D1 database: `purebreed-db`

Do it for **Production** (and Preview if you use preview deployments). Then **redeploy** (Deployments -> latest -> Retry, or push any commit).

## Phase 7 — Verify the live site
1. Storefront loads (add products in Admin if you skipped the sample data).
2. `/admin/login` works with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. Admin -> Products: add a product with an image URL, "Active" ticked. It appears in the shop.
4. Place a test order (cash on delivery). Admin -> Orders shows it with the correct total (the server prices it).
5. `/track-order` finds it by its number.
6. Admin -> Orders -> **Test Steadfast connection** shows your balance.
7. First real parcel: open a genuine order -> **Send to Steadfast** -> check name / phone (11 digits, 01…) / address / cash to collect -> **Book parcel**.

## Phase 8 — Custom domain (optional, free)
Pages project -> **Custom domains -> Set up a domain**. Then update `NEXT_PUBLIC_SITE_URL` and redeploy.

## Day to day
- Every `git push` to `main` re-deploys automatically.
- Order flow: customer orders -> Admin -> Orders -> **Send to Steadfast** -> later **Sync status**
  (delivered / cancelled update the order automatically; "…approval pending" is not final).
- Product data is only in the database; back it up now and then (see DATABASE.md).

## Troubleshooting
| Symptom | Likely cause |
|---|---|
| Shop is empty / API errors | D1 binding `DB` missing or not redeployed (Phase 6), or schema not created (Phase 3) |
| "D1 database binding `DB` is missing" | same as above |
| Admin login says "not configured" | `ADMIN_EMAIL`, `ADMIN_PASSWORD` or `SESSION_SECRET` missing (needs 32+ chars); redeploy |
| "Too many failed attempts" | 5 wrong logins from your IP; wait 15 minutes |
| 401 on admin pages after a while | the session lasts 7 days; sign in again |
| "Steadfast rejected the API keys" | fix the secrets and redeploy; don't keep clicking (10 failures in 5 minutes = 1-hour lockout) |
| Build fails on Node version | add plain variable `NODE_VERSION=22` |

## Free-tier limits
- **Pages Functions:** 100,000 requests/day, 10 ms CPU per request (time waiting on D1/Steadfast does not count). Each shop page view makes one product request.
- **D1:** 5 GB, 5 million rows read/day, 100,000 rows written/day (queries fail past the daily limit). The schema's indexes keep reads small.
- **Static files:** free and unlimited.
- If the logs ever show "Exceeded CPU", the $5/month Workers Paid plan lifts it.
