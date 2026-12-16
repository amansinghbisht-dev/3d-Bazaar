<div align="center">

# KARTLINE

**Multi-category e-commerce marketplace storefront built with React 19, Vite 6, Tailwind CSS 4, and live DummyJSON catalog normalization.**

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

## Storefront Preview

![KARTLINE Desktop Storefront](./docs/screenshots/desktop-1440.png)

| Catalog & Faceted Filtering | Slide-Over Cart Drawer |
| :---: | :---: |
| ![Catalog View](./docs/screenshots/catalog-1440.png) | ![Cart Drawer](./docs/screenshots/cart-drawer.png) |

| Tablet (`768×1024`) | Mobile (`390×844`) |
| :---: | :---: |
| ![Tablet View](./docs/screenshots/tablet-768.png) | ![Mobile View](./docs/screenshots/mobile-390.png) |

---

## Highlights & Architecture

- **URL-Synced Catalog Filtering**: [CatalogPage.jsx](src/pages/CatalogPage.jsx) syncs department, multi-brand, price range, rating, stock, search query (`q`), and sort state directly with `useSearchParams` via [catalogQuery.js](src/lib/catalogQuery.js) for shareable, refresh-safe queries.
- **INR & MRP Normalization**: [api.js](src/services/api.js) fetches 8 marketplace departments from DummyJSON and normalizes USD pricing, discount percentages, MRP savings, SKUs, shipping copy, and Indian warranty metadata.
- **Versioned `localStorage` Persistence**: [StoreContext.jsx](src/context/StoreContext.jsx) persists cart, wishlist, recently viewed products, reduced-motion preferences, and multi-step checkout drafts under versioned keys (`kartline_*_v2`).
- **Accessible Interactive Overlays**: Includes a keyboard-driven [CommandPalette.jsx](src/components/CommandPalette.jsx) (`Esc` close, instant search jump), slide-over [CartDrawer.jsx](src/components/CartDrawer.jsx), and toast notifications.
- **Multi-Viewport Playwright QA**: [auto-verify.mjs](scripts/auto-verify.mjs) serves `dist/` locally and validates desktop (`1440×900`), tablet (`768×1024`), mobile (`390×844`), and reduced-motion states with zero-overflow and broken-image checks.
- **CI, GitHub Pages & SPA Hosting**: Automated build checks ([ci.yml](.github/workflows/ci.yml)), GitHub Pages deployment ([deploy.yml](.github/workflows/deploy.yml)) with `404.html` SPA fallback, plus `vercel.json` and `public/_redirects` rewrites for React Router deep links.

---

## Quick Start

```bash
npm install        # Install dependencies
npm run dev        # Start local dev server at http://127.0.0.1:5173
npm run build      # Build production bundle to dist/
npm run preview    # Preview production bundle locally
npm run verify     # Run Playwright multi-viewport QA against dist/
```
