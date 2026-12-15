import { Link } from 'react-router-dom';
import { MARKETPLACE_CATEGORIES } from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';

export default function Footer() {
  const { prefs, toggleReducedMotion } = useStore();

  return (
    <footer className="mt-12 bg-[var(--nav-bg)] text-white border-t border-white/10">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/15">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 min-h-[44px]">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">
                K
              </span>
              <span className="text-lg font-bold tracking-tight">
                KARTLINE<span className="text-[var(--accent)]">.in</span>
              </span>
            </Link>
            <p className="text-sm text-slate-300 leading-relaxed">
              Multi-category electronics, watches, accessories, home decor, and sports gear with live stock and transparent pricing.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
              Top Departments
            </h3>
            <ul className="space-y-1 text-sm">
              {MARKETPLACE_CATEGORIES.slice(1, 5).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/catalog?category=${cat.id}`}
                    className="inline-flex items-center min-h-[44px] text-white/90 hover:text-[var(--accent)]"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
              Lifestyle &amp; Home
            </h3>
            <ul className="space-y-1 text-sm">
              {MARKETPLACE_CATEGORIES.slice(5).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/catalog?category=${cat.id}`}
                    className="inline-flex items-center min-h-[44px] text-white/90 hover:text-[var(--accent)]"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
              Account &amp; Preferences
            </h3>
            <ul className="space-y-1 text-sm">
              <li>
                <Link
                  to="/wishlist"
                  className="inline-flex items-center min-h-[44px] text-white/90 hover:text-[var(--accent)]"
                >
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link
                  to="/checkout"
                  className="inline-flex items-center min-h-[44px] text-white/90 hover:text-[var(--accent)]"
                >
                  Express Checkout
                </Link>
              </li>
              <li className="pt-2">
                <button
                  type="button"
                  data-reduced-motion-toggle="true"
                  onClick={toggleReducedMotion}
                  aria-pressed={prefs.reducedMotion}
                  className="btn-tactile inline-flex items-center justify-center rounded border border-white/25 bg-white/10 hover:bg-white/20 px-4 min-h-[44px] text-xs font-semibold text-white"
                >
                  Reduce motion: {prefs.reducedMotion ? 'On' : 'Off'}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300">
          <p>KARTLINE India · Indiranagar, Bengaluru · support@kartline.example</p>
          <p>Pan-India Delivery · Prices inclusive of GST · Simulated demo checkout</p>
        </div>
      </div>
    </footer>
  );
}
