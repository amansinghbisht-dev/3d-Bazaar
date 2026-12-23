# Project Report — KARTLINE (`kartLine`)

- **Project Name:** KARTLINE (`mono-desk-storefront` in `package.json`)
- **Repository Path:** `D:\React\store\hardware & accessories`
- **Remote Origin:** `https://github.com/amansinghbisht-dev/kartLine.git`
- **Report Date:** 2026-12-21
- **Tech Stack Summary:** React 19, Vite 6, Tailwind CSS 4, React Router 7, Lucide React, Playwright (QA)
- **Current Status:** Production bundle built (`dist/`), CI/GitHub Pages workflows configured, multi-viewport Playwright QA passed (`verify-report.json`: `passed: true`, 0 failures).

---

## Part 1 — Client / User POV

### 1. Plain-Language Overview
**KARTLINE** (`KARTLINE.in`) is a multi-category e-commerce storefront designed for Indian shoppers, featuring 8 retail departments: **Smartphones**, **Laptops**, **Mobile Accessories**, **Tablets**, **Watches**, **Sunglasses**, **Home Decor**, and **Sports Gear**.

The storefront presents prices in Indian Rupees (`₹` with `en-IN` grouping), shows live MRP strikethroughs and percentage discounts, tracks free-shipping progress above `₹499`, and provides an instant search bar, `Ctrl+K` quick-lookup palette, persistent wishlist, slide-over shopping cart, and a simulated multi-step Indian checkout flow.

### 2. Primary User Flows
1. **Landing & Discovery (`/` — `HomePage.jsx`):**
   - Users see a dark-navy promotional hero banner with 3 clickable spotlight product cards (sorted by highest discount), a 4-card deals/trust strip, two horizontal product shelves (Tech & Lifestyle), and a top-rated 8-product grid.
2. **Search & Command Lookup (`Header.jsx`, `CommandPalette.jsx`):**
   - Users can filter by department in the header dropdown, type for live dropdown suggestions (top 7 matches), or press `Ctrl+K` / `Cmd+K` anywhere to open the quick-jump command palette and press `Enter` to filter `/catalog`.
3. **Catalog Filtering & Sorting (`/catalog` — `CatalogPage.jsx`):**
   - Users filter by department, multiple brands, INR price brackets (`Under ₹2,500`, `₹2,500 – ₹15,000`, `₹15,000 – ₹50,000`, `₹50,000 & Above`), minimum rating, in-stock status, and keyword query (`q`), plus sort by Featured, Highest Discount, Price (Low/High), or Top Rated. All filters sync to URL query parameters.
4. **Product Detail (`/product/:slug` — `ProductDetailPage.jsx`):**
   - Displays image gallery, SKU, brand, rating/review count, INR price & MRP savings, edition selector (`Standard Edition` or `With 2-Year Extended Care` `+₹999`), quantity stepper, `Add to Cart`, `Buy Now` (direct to `/checkout`), wishlist toggle, specs, customer reviews, and 4 related products.
5. **Slide-Over Cart Drawer (`CartDrawer.jsx`):**
   - Accessible from the header cart button or `Move to Cart` in wishlist; shows free-delivery progress bar (`₹499` threshold), quantity controls (`1–99`), item removal, subtotal/savings summary, and `Proceed to Checkout`.
6. **Wishlist (`/wishlist` — `WishlistPage.jsx`) & Checkout (`/checkout` — `CheckoutPage.jsx`):**
   - Wishlist lets users save, review, clear, or move items directly into the cart drawer.
   - Checkout validates Indian shipping details (10-digit mobile starting `6–9`, 6-digit PIN code, state selector), delivery tier (`Standard` vs `One-Day Express Air` `+₹99`), and demo payment method (`UPI`, `Card`, `NetBanking`, `COD`), then renders a simulated order confirmation (`KL-XXXXXX`).

### 3. Visual & Motion Highlights
- **Color Palette (`src/index.css`):** Crisp light canvas (`#F1F3F6`), pure white product surfaces (`#FFFFFF`), deep navy navigation (`#131921` / `#232F3E`), amber-orange primary CTAs (`#FF9900`), and emerald deal badges (`#15803D`).
- **Typography:** `Inter` for UI copy and `IBM Plex Mono` (`font-mono-tabular`) for SKUs, discount tags, and tabular prices.
- **Micro-Interactions & Accessibility:** Tactile button press states (`btn-tactile`), subtle desktop hover zoom (`product-thumb`), `44px` minimum touch targets across interactive controls, `prefers-reduced-motion: reduce` CSS media query support, and a persisted `Reduce motion: On/Off` toggle in the footer (`data-reduced-motion`).
- **Responsive QA:** Verified at `1440×900` (desktop), `768×1024` (tablet), and `390×844` (mobile) with `0` horizontal overflow, `0` console/page errors, and `0` broken images in `.agent/verify-report.json`.

### 4. Asset & Copy Replacement Checklist

| Item | Current Placeholder / Demo State | Location | Action Required Before Launch |
| :--- | :--- | :--- | :--- |
| **Product Catalog & Images** | Live data fetched from `dummyjson.com` | `src/services/api.js:1,91,105` | Replace with merchant inventory API / CMS & CDN assets |
| **Currency Conversion** | Hardcoded `USD_TO_INR_RATE = 84`, `₹99` floor | `src/services/api.js:2,23-27` | Store native INR pricing in backend catalog |
| **Support Email & Address** | `support@kartline.example`, `Indiranagar, Bengaluru` | `src/components/Footer.jsx:99` | Replace with verified business address & support email |
| **Checkout Placeholder** | `aarav@kartline.example`, demo payment labels | `src/pages/CheckoutPage.jsx:44-49,350` | Integrate real payment gateway (Razorpay/Stripe) & order API |
| **Fallback Brand Name** | `'Kartline Select'` when `raw.brand` is missing | `src/services/api.js:61` | Ensure all SKUs have authoritative brand metadata |
| **Social / OG Metadata** | `<title>` & `description` present; no `og:*` tags | `index.html:1-26` | Add `og:title`, `og:description`, `og:image`, and `twitter:card` |
| **Favicon** | `public/favicon.svg` (222 bytes) | `index.html:9`, `public/favicon.svg` | Confirm final brand mark & add Apple Touch Icon if needed |

### 5. Launch Readiness
- **Complete Today:** Full client-side storefront UX, URL-synced catalog filtering, persistent cart/wishlist/drafts, `Ctrl+K` command palette, responsive layouts, GitHub Actions CI & Pages deployment, and Playwright multi-viewport verification.
- **Required Before Commercial Launch:** Replace DummyJSON with a real backend/database, integrate authenticated checkout & payment processing, add legal/policy pages (Privacy Policy, Terms, Returns), configure HTTP security headers on the hosting provider, and complete client copy/asset sign-off.

---

## Part 2 — Developer POV (AI-Codebase Audit)

### 1. Architecture & File Map
```text
kartLine (D:\React\store\hardware & accessories)
├── .github/workflows/
│   ├── ci.yml                 # Node 20 npm ci + npm run build on push/PR to main
│   └── deploy.yml             # GitHub Pages build (VITE_BASE_PATH=/kartLine/) + 404.html fallback
├── public/
│   ├── _redirects             # Netlify/SPA fallback: /* /index.html 200
│   └── favicon.svg
├── scripts/
│   └── auto-verify.mjs        # Local dist/ HTTP server + Playwright QA (1440, 768, 390)
├── src/
│   ├── components/            # CartDrawer.jsx, CommandPalette.jsx, Footer.jsx, Header.jsx, ProductCard.jsx
│   ├── context/               # StoreContext.jsx (catalog, cart, wishlist, recent, prefs, checkoutDraft)
│   ├── lib/                   # catalogQuery.js (formatPrice, queryCatalog, computeFacetCounts)
│   ├── pages/                 # HomePage, CatalogPage, ProductDetailPage, WishlistPage, CheckoutPage, NotFoundPage
│   ├── services/              # api.js (DummyJSON fetch + normalizeProduct)
│   ├── App.jsx                # BrowserRouter routes & StoreShell
│   ├── index.css              # Tailwind CSS 4 + CSS custom properties
│   └── main.jsx               # React 19 createRoot + BrowserRouter basename
├── index.html
├── package.json
├── vercel.json                # Vercel SPA rewrite rule
└── vite.config.js             # Vite 6 + React + Tailwind v4 plugin
```

**Verified Commands (`package.json`):**
- `npm run dev` — Vite dev server on `http://127.0.0.1:5173`
- `npm run build` — Production bundle to `dist/`
- `npm run preview` — Preview `dist/` on `http://127.0.0.1:5173`
- `npm run verify` — Runs `node scripts/auto-verify.mjs`

### 2. Dependencies & Tooling
From `package.json`:
- **Runtime:** `react` (`^19.0.0`), `react-dom` (`^19.0.0`), `react-router-dom` (`^7.1.5`), `lucide-react` (`^0.469.0`)
- **Dev:** `vite` (`^6.0.11`), `@vitejs/plugin-react` (`^4.3.4`), `tailwindcss` (`^4.0.0`), `@tailwindcss/vite` (`^4.0.0`), `playwright` (`^1.66.0`)

### 3. State, Persistence & API Flow
- **Catalog Ingestion (`src/services/api.js`):** `fetchMarketplaceCatalog(signal)` executes 8 concurrent `fetch` calls (`Promise.all`) to `https://dummyjson.com/products/category/<cat>` and normalizes records via `normalizeProduct()`. Direct deep links to uncached products fall back to `fetchProductById(id, signal)`.
- **Global State (`src/context/StoreContext.jsx`):** `StoreProvider` holds `products`, `loading`, `error`, `cart`, `wishlist`, `recentIds`, `prefs`, `checkoutDraft`, `cartDrawerOpen`, `commandPaletteOpen`, and `toastMsg`.
- **`localStorage` Keys:**
  - `kartline_cart_v2` — Array of cart items keyed by `variantKey` (`${product.id}::${variantLabel}`)
  - `kartline_wishlist_v2` — Array of saved product summaries
  - `kartline_prefs_v2` — `{ reducedMotion: boolean }`
  - `kartline_checkout_draft_v2` — Shipping & payment form draft
  - `kartline_recent_v2` — Up to 8 recently viewed product IDs
- **Cross-Tab Sync:** `window.addEventListener('storage', ...)` syncs `cart`, `wishlist`, and `prefs` across browser tabs.

### 4. Environment Variables (Names Only)

| Variable Name | Purpose | Referenced At | Required |
| :--- | :--- | :--- | :--- |
| `VITE_BASE_PATH` | Sets Vite `base` path for subpath deployments (e.g., `/kartLine/` on GitHub Pages) | `vite.config.js:6`, `.github/workflows/deploy.yml:40` | Optional (defaults to `'/'`) |
| `BASE_URL` | Vite-injected `import.meta.env.BASE_URL` passed to `<BrowserRouter basename>` | `src/main.jsx:9` | Built-in (Vite) |
| `TMPDIR` / `TEMP` | Redirects Playwright temporary files to `.agent/tmp` during QA | `scripts/auto-verify.mjs:14-15` | Optional (QA script) |

### 5. AI-Generated Tech-Debt Watchlist
- **`opacity: 0` / CLS / Motion Traps:**
  - No `opacity: 0` reveal traps or ScrollTrigger dependencies observed (verified by `verify-report.json`: `hiddenSections: []`).
  - `src/index.css:78-83` disables `.btn-tactile` and `.product-thumb` transitions under `@media (prefers-reduced-motion: reduce)`.
  - `CartDrawer.jsx:51` respects `prefs.reducedMotion` for drawer slide transitions, though `animate-pulse` loading skeletons (`HomePage.jsx:94`, `ProductDetailPage.jsx:97`) rely on OS `prefers-reduced-motion` rather than `data-reduced-motion`.
- **WebGL / Canvas / Listener Cleanup:**
  - `0` WebGL canvases used (`verify-report.json`).
  - All `useEffect` listeners (`storage`, `keydown`, `mousedown`) and `AbortController`s in `StoreContext.jsx`, `Header.jsx`, `CartDrawer.jsx`, `CommandPalette.jsx`, `CatalogPage.jsx`, and `ProductDetailPage.jsx` include proper cleanup functions.
  - Minor: `toastTimerRef.current` (`StoreContext.jsx:130-132`) is not cleared on `StoreProvider` unmount.
- **TODOs / FIXMEs / Stubs:**
  - `0` `TODO`, `FIXME`, or `HACK` markers found in `src/`.
  - Checkout and payment methods (`CheckoutPage.jsx:44-49,104-129`) are client-side simulations.
- **Fragile Assumptions:**
  - **No Offline/Error Catalog Fallback:** If `dummyjson.com` is unreachable or rate-limited, the storefront displays an error state with a retry button; there is no local `src/data/` fallback dataset.
  - **No React ErrorBoundary:** `src/App.jsx` does not wrap `<Routes>` in an ErrorBoundary to gracefully catch unexpected render exceptions.
  - **Guarded `localStorage`:** `readJsonStorage` and `writeJsonStorage` (`src/context/StoreContext.jsx:12-27`) are properly wrapped in `try/catch`.
