# KARTLINE (`kartLine`)

Multi-category React e-commerce marketplace storefront featuring live DummyJSON product catalog integration, INR pricing & MRP savings calculation, client-side filtering/sorting, a quick-search command palette, slide-over cart drawer, wishlist, and multi-step checkout persistence.

---

## Screenshots

### Desktop (`1440×900`)
![KARTLINE Desktop Storefront](./docs/screenshots/desktop-1440.png)

### Catalog & Filtering (`1440×900`)
![KARTLINE Catalog View](./docs/screenshots/catalog-1440.png)

### Slide-Over Cart Drawer
![KARTLINE Cart Drawer](./docs/screenshots/cart-drawer.png)

<details>
<summary>Tablet (768×1024), Mobile (390×844), and Reduced Motion captures</summary>

#### Tablet (`768×1024`)
![KARTLINE Tablet](./docs/screenshots/tablet-768.png)

#### Mobile (`390×844`)
![KARTLINE Mobile](./docs/screenshots/mobile-390.png)

#### Reduced Motion (`1440×900`)
![KARTLINE Reduced Motion](./docs/screenshots/reduced-motion-1440.png)

</details>

---

## Tech Stack

- **UI & Routing:** React 19, React DOM 19, React Router DOM 7
- **Styling & Icons:** Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React
- **Build Tooling:** Vite 6
- **Data Layer:** DummyJSON Products API (`src/services/api.js`) with INR normalization & versioned `localStorage` persistence
- **Verification:** Playwright (`scripts/auto-verify.mjs`) across desktop, tablet, mobile, and reduced-motion viewports
- **SPA Hosting Rewrites:** `vercel.json` and `public/_redirects`

---

## Key Features

- **Multi-Route Storefront:**
  - `/` (`HomePage`) — Marketplace landing & curated department highlights
  - `/catalog` (`CatalogPage`) — Department filtering, search query, and sorting via `catalogQuery.js`
  - `/product/:slug` (`ProductDetailPage`) — Product gallery, specs, stock status, warranty, and reviews
  - `/wishlist` (`WishlistPage`) — Saved items with quick move-to-cart actions
  - `/checkout` (`CheckoutPage`) — Persisted shipping, delivery tier, and payment draft state
  - `*` (`NotFoundPage`) — Graceful fallback route
- **Interactive Overlays:**
  - Slide-over `CartDrawer` with live subtotal & quantity controls
  - Keyboard-accessible `CommandPalette` for instant product lookup
- **Persistent State (`StoreContext`):** Versioned `localStorage` state for cart, wishlist, recently viewed products, motion preferences, and checkout draft.

---

## Project Structure

```text
.
├── docs/
│   └── screenshots/          # Verified desktop, tablet, mobile, and UI captures
├── public/
│   ├── _redirects            # Netlify / Cloudflare Pages SPA fallback
│   └── favicon.svg
├── scripts/
│   └── auto-verify.mjs       # Playwright multi-viewport QA & screenshot capture
├── src/
│   ├── components/           # CartDrawer, CommandPalette, Footer, Header, ProductCard
│   ├── context/              # StoreContext (cart, wishlist, recent, prefs, checkout)
│   ├── lib/                  # catalogQuery (search, filter, sort, price formatting)
│   ├── pages/                # Home, Catalog, ProductDetail, Wishlist, Checkout, NotFound
│   ├── services/             # DummyJSON API adapter & INR product normalizer
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── vercel.json               # Vercel SPA rewrite rules
└── vite.config.js
```

---

## Local Setup & Scripts

```bash
# Install dependencies
npm install

# Start development server (http://127.0.0.1:5173)
npm run dev

# Build production bundle
npm run build

# Preview production build locally
npm run preview

# Run Playwright verification suite (expects build in dist/)
npm run verify
```
