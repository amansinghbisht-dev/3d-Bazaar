import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import { formatPrice } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function HomePage() {
  const { products, loading, error, reloadCatalog } = useStore();

  const heroSpotlight = useMemo(() => {
    if (products.length === 0) return [];
    return [...products]
      .sort((a, b) => b.discountPercentage - a.discountPercentage)
      .slice(0, 3);
  }, [products]);

  const maxDiscount = useMemo(() => {
    if (products.length === 0) return 0;
    return Math.max(...products.map((p) => p.discountPercentage));
  }, [products]);

  const techShelf = useMemo(
    () =>
      products
        .filter((p) => ['smartphones', 'laptops', 'mobile-accessories', 'tablets'].includes(p.category))
        .slice(0, 10),
    [products]
  );

  const lifestyleShelf = useMemo(
    () =>
      products
        .filter((p) => ['mens-watches', 'sunglasses', 'home-decoration', 'sports-accessories'].includes(p.category))
        .slice(0, 10),
    [products]
  );

  const featuredGrid = useMemo(
    () =>
      [...products]
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 8),
    [products]
  );

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 space-y-6">
      {/* Promotional Hero Banner */}
      <section className="rounded-lg overflow-hidden bg-[#131921] bg-gradient-to-r from-[#131921] via-[#1E293B] to-[#0F172A] text-white border border-[#1E293B]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 p-6 sm:p-8 lg:p-10">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#292524] border border-[var(--accent)]/40 px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SUPERSTORE SEASONAL DROP · UP TO {maxDiscount || 20}% OFF</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.08]">
              Flagship Tech, Watches, Decor &amp; Gear — All in One Store.
            </h1>

            <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
              Shop {loading ? 'curated' : `${products.length} verified`} products across 8 departments with live stock,
              instant price drops, verified customer ratings, and fast dispatch.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/catalog?sort=discount-desc"
                className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-5 min-h-[46px] text-sm font-bold"
              >
                Shop Top Deals
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/catalog?category=smartphones"
                className="btn-tactile inline-flex items-center gap-2 rounded border border-white/25 bg-[#1E293B] hover:bg-[#334155] text-white px-5 min-h-[46px] text-sm font-semibold"
              >
                Explore Electronics
              </Link>
            </div>
          </div>

          {/* 3 Clickable Featured Hero Product Cards -> Direct Product Detail Page */}
          <div className="lg:col-span-5 grid grid-cols-3 gap-3">
            {loading
              ? Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="h-44 rounded-md bg-white/10 animate-pulse" />
                ))
              : heroSpotlight.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    className="btn-tactile group rounded-md bg-white text-[var(--text)] p-3 text-left flex flex-col justify-between hover:ring-2 hover:ring-[var(--accent)] min-h-[44px]"
                  >
                    <div>
                      <span className="inline-block rounded-sm bg-[var(--deal-green)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-white">
                        {item.discountPercentage}% OFF
                      </span>
                      <div className="mt-2 h-24 flex items-center justify-center bg-[var(--surface-alt)] rounded p-1.5">
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="text-xs font-semibold line-clamp-1">{item.title}</div>
                      <div className="text-xs font-bold text-[var(--deal-green)] tabular-nums mt-0.5">
                        {formatPrice(item.price)}
                      </div>
                    </div>
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* Deals & Offers Strip */}
      <section aria-label="Deals and offers" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          to="/catalog?sort=discount-desc"
          className="btn-tactile flex items-center gap-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--text)]/40 min-h-[44px]"
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#FEF3C7] text-[#B45309]">
            <Tag className="h-5 w-5" />
          </span>
          <div>
            <div className="text-sm font-bold text-[var(--text)]">Mega Price Drops</div>
            <div className="text-xs text-[var(--muted)]">Up to {maxDiscount || 20}% off live MRP</div>
          </div>
        </Link>

        <Link
          to="/catalog?rating=4&sort=rating-desc"
          className="btn-tactile flex items-center gap-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--text)]/40 min-h-[44px]"
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--deal-bg)] text-[var(--deal-green)]">
            <Star className="h-5 w-5" />
          </span>
          <div>
            <div className="text-sm font-bold text-[var(--text)]">4★ &amp; Above Bestsellers</div>
            <div className="text-xs text-[var(--muted)]">Top-rated electronics &amp; gear</div>
          </div>
        </Link>

        <Link
          to="/catalog?category=laptops"
          className="btn-tactile flex items-center gap-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--text)]/40 min-h-[44px]"
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#1D4ED8]">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <div className="text-sm font-bold text-[var(--text)]">Express Tech Dispatch</div>
            <div className="text-xs text-[var(--muted)]">Laptops, tablets &amp; accessories</div>
          </div>
        </Link>

        <Link
          to="/catalog?category=mens-watches"
          className="btn-tactile flex items-center gap-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--text)]/40 min-h-[44px]"
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#F3F4F6] text-[var(--text)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="text-sm font-bold text-[var(--text)]">Verified Authenticity</div>
            <div className="text-xs text-[var(--muted)]">Manufacturer warranty included</div>
          </div>
        </Link>
      </section>

      {error && (
        <div className="rounded-md border border-red-300 bg-white p-6 text-center space-y-3">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => reloadCatalog()}
            className="btn-tactile inline-flex items-center gap-2 rounded bg-[#131921] text-white px-4 min-h-[44px] text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Retry Catalog Feed
          </button>
        </div>
      )}

      {/* Horizontal Shelf 1 */}
      <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">Top Electronics &amp; Tech Deals</h2>
            <p className="text-xs text-[var(--muted)]">
              Smartphones, laptops, tablets &amp; mobile accessories
            </p>
          </div>
          <Link
            to="/catalog?category=smartphones"
            className="btn-tactile shrink-0 whitespace-nowrap inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#9A3412] hover:underline min-h-[44px] px-2"
          >
            View All
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2 shelf-scroll">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="w-60 shrink-0 h-80 rounded-md bg-[var(--bg)] animate-pulse" />
              ))
            : techShelf.map((product) => (
                <div key={product.id} className="w-60 shrink-0">
                  <ProductCard product={product} />
                </div>
              ))}
        </div>
      </section>

      {/* Horizontal Shelf 2 */}
      <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">Watches, Lifestyle, Home &amp; Sports</h2>
            <p className="text-xs text-[var(--muted)]">
              Timepieces, eyewear, studio decor &amp; active gear
            </p>
          </div>
          <Link
            to="/catalog?category=home-decoration"
            className="btn-tactile shrink-0 whitespace-nowrap inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#9A3412] hover:underline min-h-[44px] px-2"
          >
            View All
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2 shelf-scroll">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="w-60 shrink-0 h-80 rounded-md bg-[var(--bg)] animate-pulse" />
              ))
            : lifestyleShelf.map((product) => (
                <div key={product.id} className="w-60 shrink-0">
                  <ProductCard product={product} />
                </div>
              ))}
        </div>
      </section>

      {/* Top Rated Marketplace Picks Grid */}
      <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">Highest-Rated Picks Across All Departments</h2>
            <p className="text-xs text-[var(--muted)]">
              Compare prices, inspect full specifications, or add straight to cart
            </p>
          </div>
          <Link
            to="/catalog"
            className="btn-tactile inline-flex items-center gap-2 rounded bg-[#131921] hover:bg-[#232F3E] text-white px-4 min-h-[44px] text-xs sm:text-sm font-semibold"
          >
            Browse Full Catalog ({products.length})
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-80 rounded-md bg-[var(--bg)] animate-pulse" />
              ))
            : featuredGrid.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>
    </main>
  );
}
