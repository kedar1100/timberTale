# TimberTale — Furniture Configuration App

A small full-stack app where a user browses furniture by category, opens a
product, adjusts its dimensions and texture, and saves the configuration to a
PostgreSQL database. Saved configurations are reloaded the next time the app is
opened on the same browser.

## Tech stack

| Layer    | Technology                                  |
| -------- | ------------------------------------------- |
| Frontend | React 19 + Vite + React Router (JavaScript) |
| Backend  | Node.js + Express                           |
| Database | PostgreSQL (hosted on Neon) via `pg`      |
| Dataabase management | DBeaver + Neon       |



## Pages

```
/                    → "Shop by Categories" (4 category tiles)
/category/:category  → products in that category
/product/:id         → slideshow (left) + name, price, customizer (right)
/search?q=...        → fuzzy product search results
```

## Project structure

```
timber-tale/
├── .env                  # Neon credentials (not committed)
├── .env.example          # template for .env
├── vite.config.js        # dev proxy: /api -> http://localhost:3001
├── vercel.json           # Vercel rewrites: /api/* -> function, SPA fallback
├── api/
│   └── index.js          # Vercel serverless entry: exports the Express app
├── src/
│   ├── main.jsx          # React entry point + BrowserRouter
│   ├── App.jsx           # header + routes
│   ├── api.js            # every fetch() call to the REST API
│   ├── images.js         # picks product/category images from src/assets
│   ├── idevice.js        # generates and caches the anonymous device id
│   ├── format.js         # price formatting, slug → label
│   ├── pages/
│   │   ├── Categories.jsx
│   │   ├── CategoryProducts.jsx
│   │   ├── ProductDetail.jsx
│   │   └── SearchResults.jsx
│   ├── components/
│   │   ├── ProductCard.jsx
│   │   └── Slideshow.jsx
│   ├── assets/           # optional images, see "Product images" below
│   ├── index.css         # base styles
│   └── style.css         # app styles
└── server/
    ├── index.js          # Express app and routes
    ├── db.js             # pg connection pool
    ├── schema.sql        # table definitions (+ safe upgrade for existing DBs)
    ├── seed.sql          # 12 products (3 per category)
    └── setup.js          # runs schema.sql + seed.sql
```

## 1. Setup

Requirements: Node.js 20+ and a PostgreSQL database (Neon works out of the box).

```bash
npm install
```

Create `.env` in the project root with your database credentials:

```
PGHOST='<project>-pooler.<region>.aws.neon.tech'
PGDATABASE='neondb'
PGUSER='<user>'
PGPASSWORD='<password>'
PGSSLMODE='require'
PGCHANNELBINDING='require'
```

Create the tables and the sample catalogue:

```bash
npm run db:setup
```

You should see `Database ready. 12 products in the catalogue.` The script is
safe to run again: tables are created only if missing and products are inserted
or updated by name.

## 2. Run

```bash
npm run dev:all
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:3001/api/health](http://localhost:3001/api/health)

Run them separately if you prefer:

```bash
npm run dev      # frontend only
npm run server   # API only
```

| Script               | What it does                                  |
| -------------------- | --------------------------------------------- |
| `npm run dev`      | Vite dev server for the React app             |
| `npm run server`   | Express API with auto-restart on file changes |
| `npm run dev:all`  | Both at once                                  |
| `npm run db:setup` | Creates tables and seeds products             |
| `npm run build`    | Production build of the frontend              |
| `npm run preview`  | Serves the production build                   |
| `npm run lint`     | ESLint                                        |

## 3. Database design

Two tables.

**`products`** — the catalogue and its default dimensions.

| Column       | Type          | Notes                        |
| ------------ | ------------- | ---------------------------- |
| id           | SERIAL        | primary key                  |
| product_name | TEXT          | unique                       |
| slug         | TEXT          | unique, used to match images |
| category     | TEXT          | `sofa`, `wardrobe`, …   |
| price        | NUMERIC(10,2) | fixed price in INR           |
| length_mm    | INTEGER       | > 0                          |
| width_mm     | INTEGER       | > 0                          |
| height_mm    | INTEGER       | > 0                          |

**`configurations`** — what a device saved for a product.

| Column     | Type        | Notes                                        |
| ---------- | ----------- | -------------------------------------------- |
| device_id  | TEXT        | anonymous id generated in the browser        |
| product_id | INTEGER     | FK → `products.id`, cascades on delete    |
| length_mm  | INTEGER     | > 0                                          |
| width_mm   | INTEGER     | > 0                                          |
| height_mm  | INTEGER     | > 0                                          |
| texture    | TEXT        | `oak`, `walnut`, `white`, `charcoal` |
| updated_at | TIMESTAMPTZ | set to `now()` on every save               |

The primary key is `(device_id, product_id)`, so there is **one saved
configuration per device per product**. Saving again updates that row
(`INSERT … ON CONFLICT … DO UPDATE`) instead of creating duplicates.

The seed contains 12 products: 3 each for Sofa, Wardrobe, Study Table and Bed.

### Device identity

There is no login. On first visit, `src/idevice.js` builds a browser
fingerprint (user agent, screen size, etc.) and caches it in `localStorage`.
That id is sent on every request as the `X-Device-Id` header, so the API knows
which device's configurations to return. It is an anonymous identifier, not a
security mechanism.

## 4. REST API

All endpoints return JSON. Except for the health check, every request needs the
`X-Device-Id` header.

| Method | Endpoint                           | Body                                                    | Response                       |
| ------ | ---------------------------------- | ------------------------------------------------------- | ------------------------------ |
| GET    | `/api/health`                    | –                                                      | `{ "ok": true }`             |
| GET    | `/api/categories`                | –                                                      | `[{ category, count }]`      |
| GET    | `/api/products`                  | –                                                      | list of products               |
| GET    | `/api/products?category=bed`     | –                                                      | only that category             |
| GET    | `/api/products?q=qeun+bed`       | –                                                      | fuzzy search matches           |
| GET    | `/api/products/:id`              | –                                                      | one product                    |
| POST   | `/api/configurations`            | `{ productId, lengthMm, widthMm, heightMm, texture }` | `201` + saved configuration  |
| GET    | `/api/configurations/:productId` | –                                                      | saved configuration or `404` |
| DELETE | `/api/configurations/:productId` | –                                                      | `204 No Content`             |

`GET /api/products` returns **effective** values: the device's saved
configuration if one exists, otherwise the product defaults. `customized`
is `true` when a saved configuration exists.

`GET /api/products?q=...` does a fuzzy search. Each word in the query is
compared against the words in the product's name, slug and category using
PostgreSQL's `levenshtein()` (from the `fuzzystrmatch` extension). A word is
accepted when its edit distance is within a small limit, or when it is a
substring (so `ward` finds `Wardrobe`). Results are ranked by total edit
distance, so exact matches come first and typos like `qeun bed` still find
`Queen Bed`. Combine `q` with `category` to search inside one category.

Example:

```bash
curl -H "X-Device-Id: demo-device" http://localhost:3001/api/products

curl -X POST http://localhost:3001/api/configurations \
  -H "Content-Type: application/json" \
  -H "X-Device-Id: demo-device" \
  -d '{"productId":1,"lengthMm":1650,"widthMm":900,"heightMm":800,"texture":"walnut"}'
```

Validation errors return `400`, unknown products `404`, unexpected failures `500`.

## 5. Product images (optional)

The slideshow looks for images in this order:

1. `src/assets/products/<slug>/` — photos for one product
   (e.g. `src/assets/products/queen-bed/1.webp`, `2.webp`, `3.webp`)
2. `src/assets/<category>/` — photos shared by a whole category
   (e.g. `src/assets/bed/bed1.webp` … `bed6.webp`)
3. otherwise three placeholder slides labelled `Photo 1/2/3`

Supported extensions: `webp`, `png`, `jpg`, `jpeg`. Files are sorted by name,
so `1.webp`, `2.webp`, `10.webp` appear in numeric order. No code change is
needed after adding images — just refresh.

## 6. What happens when Save is clicked

1. `ProductDetail.jsx` keeps length, width, height and texture in React state.
2. `saveConfig()` in `src/api.js` sends `POST /api/configurations` with a JSON
   body and the `X-Device-Id` header.
3. Vite proxies the request from port `5173` to the Express server on port `3001`.
4. Express parses the body (`express.json()`), validates dimensions and texture,
   and reads the device id from the header.
5. `server/index.js` runs a parameterised `INSERT … ON CONFLICT … DO UPDATE`
   against PostgreSQL through the `pg` pool.
6. Postgres returns the stored row; Express replies `201` with the saved values.
7. React updates the product, so the page shows the new dimensions, texture and
   a "Customized" badge.
8. On reload, `GET /api/products/:id` reads the saved row back from the
   database, so the configuration is still there.

## 7. Deployment (Vercel)

The frontend is static files and the Express app runs as a single Vercel
serverless function, so everything is served from one origin — no CORS, and
`src/api.js` still calls the relative path `/api/...`.

How the pieces fit:

```
browser ──► vercel.app/            ──► dist/index.html      (static, SPA)
        ──► vercel.app/assets/*    ──► dist/assets/*        (static)
        ──► vercel.app/api/*       ──► api/index.js ──► server/index.js ──► Neon
        ──► vercel.app/product/4   ──► dist/index.html      (SPA fallback)
```

- `api/index.js` exports the Express app as the function handler.
- `server/index.js` only calls `app.listen()` when `process.env.VERCEL` is
  absent, so the same file works locally and in the function.
- `vercel.json` rewrites `/api/:path*` to the function and every non-`/api`
  path to `index.html` (which is what makes deep links like `/product/4` work).

### Deploy steps

1. Import the repo at <https://vercel.com/new>. Settings: framework **Vite**,
   build `npm run build`, output `dist`, root `./`.
2. Add the database credentials under **Settings → Environment Variables**
   (`.env` is gitignored, so the function has no credentials otherwise). Same
   keys as `.env`, **without** the surrounding quotes:

   | Name         | Value                                    |
   | ------------ | ---------------------------------------- |
   | `PGHOST`     | `<project>-pooler.<region>.aws.neon.tech` |
   | `PGDATABASE` | `neondb`                                 |
   | `PGUSER`     | `<user>`                                 |
   | `PGPASSWORD` | `<password>`                             |
   | `PGSSLMODE`  | `require` (optional)                     |
3. If this is a fresh Neon database, run `npm run db:setup` once locally against
   it. That creates the tables and the `fuzzystrmatch` extension that powers
   fuzzy search. The script is not part of the deploy.

### Verifying a deployment

| URL                     | Expected                                    |
| ----------------------- | ------------------------------------------- |
| `/api/health`           | `{"ok":true}`                               |
| `/api/categories`       | one row per category                        |
| `/api/products?q=qeun+bed` | only Queen Bed (fuzzy search works)     |
| `/product/4`            | product page, no 404 (SPA rewrite works)    |
| `/category/foo`         | "No furniture found" empty state            |
| Save, then reload       | configuration still there                   |

If `/api/*` returns Vercel's HTML 404, the function is not deployed. If it
returns `500` with `{"ok":false,...}`, the `PG*` variables are missing. If a
deep link 404s, the `index.html` rewrite is missing.
