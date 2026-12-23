# Security Audit Report — KARTLINE (`kartLine`)

- **Audit Level:** `moderate` (Static Analysis, Dependency Audit, Config/Header Hardening Review & Safe Local Checks)
- **Repository Path:** `D:\React\store\hardware & accessories`
- **Audit Date:** 2026-12-21
- **Scope:** Static source (`src/`, `index.html`, `public/`), built bundle (`dist/`), dependency tree (`npm audit --json`), hosting/CI configs (`vercel.json`, `public/_redirects`, `.github/workflows/`), and local dev server check (`http://127.0.0.1:5173` — not running at audit time). No external domains were actively probed.

---

## Executive Summary

| Category / Severity | Count | Status / Notes |
| :--- | :---: | :--- |
| **Critical** | 0 | None found |
| **High** | 0 | None found |
| **Medium** | 2 | Missing HTTP security headers; external runtime/font trust without CSP/SRI |
| **Low** | 2 | Unencrypted PII draft persistence in `localStorage`; client-side price/order simulation |
| **Dependency Vulnerabilities (`npm audit`)** | 0 | 0 vulnerabilities across 162 packages (`9` prod, `154` dev, `82` optional) |
| **Secret & XSS Static Scans** | Clean | 0 tracked `.env*` files, 0 hardcoded secrets in `src/` or `dist/`, 0 DOM XSS sinks |

---

## Detailed Findings

### [MEDIUM-01] Missing HTTP Security Headers in Hosting & App Config
- **Location:** `vercel.json:1-3`, `public/_redirects:1`, `index.html:1-26`, `.github/workflows/deploy.yml:1-58`
- **Evidence:** `vercel.json` only defines SPA rewrites (`"rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]`) and `public/_redirects` only contains `/* /index.html 200`. Neither configures `Content-Security-Policy`, `X-Frame-Options` (or `CSP frame-ancestors`), `X-Content-Type-Options`, `Referrer-Policy`, or `Strict-Transport-Security`. `index.html` also omits a `<meta http-equiv="Content-Security-Policy">` fallback for static hosts like GitHub Pages (which does not support custom response headers).
- **Reproduction Steps:**
  1. Inspect `vercel.json` and `public/_redirects` — no `headers` block or header rules are present.
  2. When deployed to GitHub Pages or Vercel as-is, responses lack clickjacking protection (`frame-ancestors` / `X-Frame-Options`) and MIME-sniffing protection (`nosniff`).
- **Recommended Fix:**
  - Add a `headers` array to `vercel.json` setting `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and a strict `Content-Security-Policy` (`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https://cdn.dummyjson.com data:; connect-src 'self' https://dummyjson.com; frame-ancestors 'none';`).
  - For GitHub Pages, add a `<meta http-equiv="Content-Security-Policy" ...>` tag in `index.html` (noting `frame-ancestors` must be enforced at the HTTP header level when moving to a configurable host/CDN).

---

### [MEDIUM-02] External Runtime Dependencies (DummyJSON & Google Fonts) Without CSP/SRI Guardrails
- **Location:** `index.html:16-20`, `src/services/api.js:1,91,105`
- **Evidence:** `index.html` loads Google Fonts stylesheets (`https://fonts.googleapis.com/css2?...`) without Subresource Integrity (`integrity` attribute, as Google Fonts serves dynamic user-agent-specific CSS), and `src/services/api.js` fetches product JSON and image URLs directly from `https://dummyjson.com` at runtime without schema/URL-origin validation on `raw.thumbnail` / `raw.images`.
- **Reproduction Steps:**
  1. Inspect `index.html:16-20` and `src/services/api.js:46-83`.
  2. Any compromised third-party response from `dummyjson.com` supplying an arbitrary image URL (`https://...`) would be rendered in `<img src={...}>` across `ProductCard.jsx`, `CartDrawer.jsx`, and `ProductDetailPage.jsx`.
- **Recommended Fix:**
  - Self-host `Inter` and `IBM Plex Mono` via `@fontsource/inter` and `@fontsource/ibm-plex-mono` (or local `public/fonts/`) to eliminate external font requests.
  - Validate that normalized image URLs in `normalizeProduct()` (`src/services/api.js`) use `https:` and belong to an allowlisted CDN host before rendering, and enforce `img-src` / `connect-src` via CSP.

---

### [LOW-01] Checkout PII Draft Persisted Indefinitely in `localStorage`
- **Location:** `src/context/StoreContext.jsx:8,107-109`, `src/pages/CheckoutPage.jsx:104-129`
- **Evidence:** `StoreContext` persists `checkoutDraft` (`fullName`, `email`, `phone`, `address`, `landmark`, `city`, `state`, `pinCode`) to `localStorage` under `kartline_checkout_draft_v2`. After placing a simulated order in `CheckoutPage.jsx:128`, `clearCart()` is called, but `checkoutDraft` is not cleared.
- **Reproduction Steps:**
  1. Fill out the shipping form on `/checkout` and complete an order.
  2. Open DevTools → Application → Local Storage → inspect `kartline_checkout_draft_v2`; all entered PII remains stored in plaintext.
- **Recommended Fix:**
  - Use `sessionStorage` instead of `localStorage` for checkout drafts, and reset `checkoutDraft` to `DEFAULT_CHECKOUT_DRAFT` upon order completion (or provide an explicit "Clear saved address" action).

---

### [LOW-02] Client-Side Price, Discount & Order Reference Generation
- **Location:** `src/services/api.js:23-41`, `src/pages/ProductDetailPage.jsx:127-139`, `src/pages/CheckoutPage.jsx:69-74,104-129`
- **Evidence:** Product INR prices, `With 2-Year Extended Care` (`+₹999`), free-shipping threshold (`₹499`), and order IDs (`KL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`) are computed exclusively in the browser.
- **Impact:** Expected for a static demo storefront, but unsafe if connected to a real payment/fulfillment backend without server-side recalculation.
- **Recommended Fix:** When integrating a backend, calculate all line-item totals, shipping fees, and cryptographically random order IDs on the server; treat client totals as display-only.

---

## Passed / Clean Static & Dependency Checks

- **Dependency Audit (`npm audit --json`):**
  - Ran against npm registry: **0 vulnerabilities** (`info: 0`, `low: 0`, `moderate: 0`, `high: 0`, `critical: 0`) across `162` total dependencies (`prod: 9`, `dev: 154`, `optional: 82`).
- **Secret, `.env` & Bundle Scan:**
  - `.gitignore` excludes `.env` and `.env.*` (`!.env.example`).
  - `git ls-files ".env*"` returned `0` tracked files; no `.env*` files exist in the workspace root.
  - Static regex scan of `src/` and `dist/assets/index-B5uW4iTT.js` for secret prefixes (`sk_live`, `pk_live`, `AIza`, `AKIA`, `ghp_`, `xox*-`, `BEGIN RSA PRIVATE KEY`) returned `0` matches.
- **XSS / DOM Sinks / `postMessage` / Open Redirects:**
  - Static scan of `src/` returned `0` occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, `new Function`, or `window.postMessage`.
  - All URL query parameters (`CatalogPage.jsx`, `Header.jsx`) are read via `useSearchParams()` and used strictly for in-memory filtering or internal relative `navigate('/catalog...')` routes.
- **Local Dev Server Check:**
  - Probed `http://127.0.0.1:5173` (`HEAD` request): no dev/preview server was running (`NO_DEV_SERVER_RUNNING`), so no runtime header probe was performed.
