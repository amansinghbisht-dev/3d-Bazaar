<div align="center">

# KARTLINE

**A fast, multi-department marketplace storefront built with React 19, Vite 6, and Tailwind CSS 4.**  
Live catalog normalization, INR/MRP pricing math, URL-synced filtering, and cross-viewport Playwright QA.

[![CI](https://github.com/amansinghbisht-dev/kartLine/actions/workflows/ci.yml/badge.svg)](https://github.com/amansinghbisht-dev/kartLine/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/amansinghbisht-dev/kartLine/actions/workflows/deploy.yml/badge.svg)](https://github.com/amansinghbisht-dev/kartLine/actions/workflows/deploy.yml)
[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![React Router 7](https://img.shields.io/badge/React_Router-7-ca4245?logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Playwright](https://img.shields.io/badge/Playwright-QA-2ead33?logo=playwright&logoColor=white)](https://playwright.dev/)

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-FF9900?style=for-the-badge&logo=githubpages&logoColor=white)](https://amansinghbisht-dev.github.io/kartLine/)

</div>

---

## Visual Preview

![KARTLINE Desktop Storefront](./docs/screenshots/desktop-1440.png)

| Catalog & Filtering | Cart Drawer |
| :---: | :---: |
| ![Catalog & Filtering](./docs/screenshots/catalog-1440.png) | ![Cart Drawer](./docs/screenshots/cart-drawer.png) |

| Tablet (`768×1024`) | Mobile (`390×844`) |
| :---: | :---: |
| ![Tablet View](./docs/screenshots/tablet-768.png) | ![Mobile View](./docs/screenshots/mobile-390.png) |

---

## Why It Stands Out

- **Concurrent DummyJSON Ingestion**: [api.js](src/services/api.js) fetches 8 retail departments in parallel (`Promise.all`) and normalizes raw records with slugged product URLs, SKU fallbacks, stock status, and Indian warranty metadata.
- **INR / MRP Pricing & Savings Math**: Converts USD prices at `₹84` (with a `₹99` floor), back-calculates MRP from discount percentages, formats currency with `en-IN` grouping, and tracks savings alongside the ₹499 free-shipping threshold.
- **URL-Synced Search, Filter & Sort**: [catalogQuery.js](src/lib/catalogQuery.js) and [CatalogPage.jsx](src/pages/CatalogPage.jsx) sync department, multi-brand, INR price brackets, minimum rating, stock filter, tokenized search (`q`), and sort state directly to `useSearchParams` with live facet counts (`computeFacetCounts`).
- **Persistent Cart, Wishlist & Checkout**: [StoreContext.jsx](src/context/StoreContext.jsx) persists cart items (keyed by product + variant), wishlist, recently viewed products, and checkout drafts in versioned `kartline_*_v2` `localStorage` keys with cross-tab `storage` sync.
- **`Ctrl+K` Quick Lookup**: Global `Ctrl+K` / `Cmd+K` shortcut opens [CommandPalette.jsx](src/components/CommandPalette.jsx) for instant product jumping, `Enter`-to-filter catalog navigation, and `Esc` dismissal.
- **`prefers-reduced-motion` Support**: Respects OS `@media (prefers-reduced-motion: reduce)` rules in [index.css](src/index.css) and adds a persisted `Reduce motion` footer toggle (`data-reduced-motion`) that disables slide-over drawer transitions.

---

## Architecture & Quick Start

```text
├── .github/workflows/   # CI build check & GitHub Pages deployment
├── docs/screenshots/    # Verified desktop, tablet, mobile & drawer captures
├── public/              # Static assets & SPA redirect rules
├── scripts/
│   └── auto-verify.mjs  # Local dist/ server + Playwright multi-viewport QA
└── src/
    ├── components/      # Header, Footer, ProductCard, CartDrawer, CommandPalette
    ├── context/         # StoreContext (catalog fetch, cart/wishlist/prefs persistence)
    ├── lib/             # catalogQuery.js (INR formatting, filtering, facet counts)
    ├── pages/           # Home, Catalog, ProductDetail, Wishlist, Checkout, NotFound
    └── services/        # api.js (DummyJSON client & product normalization)
```

```bash
npm install        # Install dependencies
npm run dev        # Start Vite dev server at http://127.0.0.1:5173
npm run build      # Build production bundle to dist/
npm run verify     # Run Playwright QA across 1440px, 768px & 390px viewports
```
