# KARTLINE (kartLine) — Developer Architecture & Audit Report

- **Project Name:** KARTLINE (`mono-desk-storefront` in `package.json`)
- **Repository Path:** `D:\React\store\hardware & accessories`
- **Remote Origin:** `https://github.com/amansinghbisht-dev/kartLine.git`
- **Report Date:** 2026-12-21
- **Tech Stack:** React 19, Vite 6, Tailwind CSS 4, React Router 7, Lucide React, Playwright
- **QA Status:** Production bundle built (`dist/`); Playwright QA (`scripts/auto-verify.mjs`) passed across `1440x900`, `768x1024`, and `390x844` (`verify-report.json`: `passed: true`, `0` failures).

---

## 1. Routes & Application Data Flow

All client routes are defined in `src/App.jsx` inside `<BrowserRouter basename={import.meta.env.BASE_URL}>` (`src/main.jsx:9`):

| Route | Page Component | Purpose & Data Flow |
| :--- | :--- | :--- |
| `/` | `HomePage.jsx` | Hero spotlight (top 3 discounts), deals strip, Tech & Lifestyle shelves, top-rated 8-item grid |
| `/catalog` | `CatalogPage.jsx` | URL-synced filtering (`category`, `brand`, `price`, `rating`, `stock`, `q`, `sort`) via `useSearchParams` |
| `/product/:slug` | `ProductDetailPage.jsx` | Reads from `StoreContext.products` or falls back to `fetchProductById(id)`; records recently viewed |
| `/wishlist` | `WishlistPage.jsx` | Displays saved `kartline_wishlist_v2` items with one-click `Move to Cart` |
| `/checkout` | `CheckoutPage.jsx` | Validates Indian shipping fields, persists `kartline_checkout_draft_v2`, simulates order receipt |
| `*` | `NotFoundPage.jsx` | 404 recovery links back to `/` and `/catalog` |

**Catalog, Cart & Checkout Data Flow:**
1. **Catalog Load (`src/services/api.js`):** On mount, `StoreProvider` calls `fetchMarketplaceCatalog(signal)`, which runs 8 parallel `fetch` requests (`Promise.all`) to `https://dummyjson.com/products/category/<cat>`. `normalizeProduct()` converts USD prices at `USD_TO_INR_RATE = 84` (`₹99` floor), computes MRP from `discountPercentage`, generates `slugifyProduct(title, id)`, assigns `KL-0000` SKU fallbacks, and defaults missing brands to `'Kartline Select'`.
2. **State & `localStorage` (`src/context/StoreContext.jsx`):** Cart items (keyed by `${id}::${variantLabel}`), wishlist, recent IDs (max 8), reduced-motion prefs, and checkout draft persist to `kartline_cart_v2`, `kartline_wishlist_v2`, `kartline_recent_v2`, `kartline_prefs_v2`, and `kartline_checkout_draft_v2`. Cross-tab sync runs via `window.addEventListener('storage', ...)`.
3. **Cart & Checkout:** `CartDrawer.jsx` tracks the `₹499` free-shipping threshold and quantity (`1-99`). `CheckoutPage.jsx` validates 10-digit Indian mobile numbers (`6-9` prefix) and 6-digit PIN codes, computes shipping (`₹0` or `₹49` Standard, `₹99` Express), generates a simulated `KL-XXXXXX` order ID, and calls `clearCart()`.

---

## 2. Folder & Component Map

```text
kartLine (D:\React\store\hardware & accessories)
|-- .github/workflows/
|   |-- ci.yml                 # Node 20: npm ci + npm run build on push/PR to main
|   +-- deploy.yml             # GitHub Pages build (VITE_BASE_PATH=/kartLine/) + dist/404.html
|-- public/
|   |-- _redirects             # SPA fallback: /* /index.html 200
|   +-- favicon.svg
|-- scripts/
|   |-- auto-verify.mjs        # Local dist/ HTTP server + Playwright multi-viewport QA
|   +-- export-reports.mjs     # Per-audience PDF exporter + on-demand DOCX/PPTX builders
|-- src/
|   |-- components/            # CartDrawer, CommandPalette, Footer, Header, ProductCard
|   |-- context/               # StoreContext.jsx (catalog, cart, wishlist, prefs, checkoutDraft)
|   |-- lib/                   # catalogQuery.js (formatPrice en-IN, queryCatalog, computeFacetCounts)
|   |-- pages/                 # HomePage, CatalogPage, ProductDetailPage, WishlistPage, CheckoutPage, NotFoundPage
|   |-- services/              # api.js (DummyJSON 8-category client + normalizeProduct)
|   |-- App.jsx                # Routes, StoreShell, toast notifications, scroll reset
|   |-- index.css              # Tailwind CSS 4 + CSS custom properties + reduced-motion rules
|   +-- main.jsx               # React 19 createRoot + BrowserRouter basename
|-- index.html                 # Entry HTML + Google Fonts (Inter, IBM Plex Mono)
|-- package.json               # Scripts: dev, build, preview, verify
|-- vercel.json                # Vercel SPA rewrite rule
+-- vite.config.js             # Vite 6 + React + Tailwind v4 plugin (127.0.0.1:5173)
```

---

## 3. Dependencies, Build Output & CI/CD

**Dependencies (`package.json`):**
- **Runtime:** `react` (`^19.0.0`), `react-dom` (`^19.0.0`), `react-router-dom` (`^7.1.5`), `lucide-react` (`^0.469.0`).
- **Dev:** `vite` (`^6.0.11`), `@vitejs/plugin-react` (`^4.3.4`), `tailwindcss` (`^4.0.0`), `@tailwindcss/vite` (`^4.0.0`), `playwright` (`^1.66.0`).

**Build Output (`dist/` & `vite.config.js`):**
- `dist/assets/index-B5uW4iTT.js`: `363,308` bytes (`354.8 KB`) — single main JS bundle (no route-level code splitting).
- `dist/assets/index-Cfq-hzuj.css`: `35,147` bytes (`34.3 KB`) — compiled Tailwind CSS 4 stylesheet.
- `dist/index.html`: `1,234` bytes; `dist/favicon.svg`: `222` bytes; `dist/_redirects`: `19` bytes.
- `vite.config.js` binds `server` and `preview` to `127.0.0.1:5173` and sets `base: process.env.VITE_BASE_PATH || '/'`.

**CI/CD & Base-Path Gotchas (`.github/workflows/`):**
- `ci.yml` runs `npm ci` and `npm run build` on `push`/`pull_request` to `main` (Node 20). It does **not** run `npm run verify`, ESLint, or unit tests.
- `deploy.yml` builds with `VITE_BASE_PATH=/kartLine/`, copies `dist/index.html` to `dist/404.html` for GitHub Pages SPA routing, and deploys `./dist`.
- **Base-Path Gotcha:** Building without `VITE_BASE_PATH=/kartLine/` breaks asset/router paths on GitHub Pages, while building with `/kartLine/` breaks root-domain hosts (Vercel/Netlify).

---

## 4. What `auto-verify.mjs` Checks (and What It Skips)

- **Checked across `1440x900`, `768x1024`, and `390x844`:** Console errors, uncaught page errors, failed HTTP requests, horizontal overflow, broken images, hidden sections (`opacity: 0` or `visibility: hidden`), WCAG color contrast, mobile touch targets (`>= 44x44` px), WebGL canvas count/DPR/`low-power`, `prefers-reduced-motion`, `Ctrl+K` / `Esc` command palette, and the footer `Reduce motion` toggle.
- **Not Checked:** ESLint/formatting, typechecking, unit/integration tests (none configured in `package.json`), end-to-end checkout submission, or HTTP security headers.

---

## 5. Environment Variables (Names Only)

| Variable Name | Purpose | Referenced At | Required |
| :--- | :--- | :--- | :--- |
| `VITE_BASE_PATH` | Subpath base URL for Vite builds (`/kartLine/` on GitHub Pages) | `vite.config.js:6`, `deploy.yml:40` | Optional (defaults to `'/'`) |
| `BASE_URL` | Built-in Vite env var passed to `<BrowserRouter basename>` | `src/main.jsx:9` | Built-in |
| `TMPDIR` / `TEMP` | Redirects Playwright temp files to `.agent/tmp` | `scripts/auto-verify.mjs:14-15` | Optional (QA) |

---

## 6. Security Summary & Prioritized Fix List (`docs/SECURITY_AUDIT.md`)

- **Audit Level:** `moderate` — **0 Critical, 0 High, 2 Medium, 2 Low** findings.
- **Clean Checks:** `npm audit --json` reported `0` vulnerabilities across `162` dependencies (`9` prod, `154` dev, `82` optional); `0` tracked `.env*` files; `0` hardcoded secrets in `src/` or `dist/`; `0` DOM XSS sinks (`dangerouslySetInnerHTML`, `innerHTML`, `eval`, `postMessage`).

| Priority | Severity | Issue & File | Recommended Fix |
| :--- | :--- | :--- | :--- |
| **P0** | Medium | Missing HTTP security headers (`vercel.json`, `public/_redirects`, `index.html`) | Add `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy` in `vercel.json` |
| **P1** | Medium | Unpinned external Google Fonts (`index.html`) & unvalidated DummyJSON image URLs (`src/services/api.js`) | Self-host fonts (`@fontsource`) and validate `https:` image origins + enforce CSP `img-src`/`connect-src` |
| **P2** | Low | Plaintext PII checkout draft persists in `localStorage` after order (`StoreContext.jsx`, `CheckoutPage.jsx`) | Move `kartline_checkout_draft_v2` to `sessionStorage` and clear draft on order completion |
| **P2** | Low | Client-side price, shipping, and `KL-XXXXXX` order ID generation (`CheckoutPage.jsx`, `ProductDetailPage.jsx`) | Move all pricing, shipping, and order ID generation to a backend API before live payments |

---

## 7. AI-Codebase Tech-Debt Watchlist

- **Motion & Skeletons:** `0` `opacity: 0` traps. `src/index.css:78-83` and `CartDrawer.jsx:51` respect reduced motion, but `animate-pulse` skeletons (`HomePage.jsx:94`, `ProductDetailPage.jsx:97`) rely on OS `prefers-reduced-motion` rather than `data-reduced-motion`.
- **Listeners & Timers:** `0` WebGL canvases. All `useEffect` listeners (`storage`, `keydown`, `mousedown`) and `AbortController`s clean up on unmount; `toastTimerRef.current` (`StoreContext.jsx:130-132`) is not cleared on provider unmount.
- **TODOs / Stubs:** `0` `TODO`/`FIXME`/`HACK` comments in `src/`; checkout/payment flows and `USD_TO_INR_RATE = 84` (`api.js:2`) are demo stubs.
- **Fragile Assumptions:** No local `src/data/` fallback if `dummyjson.com` is offline; `src/App.jsx` has no React `ErrorBoundary` around `<Routes>`. `localStorage` reads/writes (`StoreContext.jsx:12-27`) are safely wrapped in `try/catch`.
