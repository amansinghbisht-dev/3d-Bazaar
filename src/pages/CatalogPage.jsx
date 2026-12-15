import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, RefreshCw, SlidersHorizontal, Star, X } from 'lucide-react';
import { MARKETPLACE_CATEGORIES } from '../services/api.js';
import {
  computeFacetCounts,
  PRICE_RANGES,
  queryCatalog,
  SORT_OPTIONS,
} from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function CatalogPage() {
  const { products, loading, error, reloadCatalog } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const closeDrawerRef = useRef(null);

  const selectedCategory = searchParams.get('category') || 'all';
  const selectedBrandsParam = searchParams.get('brand') || '';
  const selectedBrands = useMemo(
    () => (selectedBrandsParam ? selectedBrandsParam.split(',').filter(Boolean) : []),
    [selectedBrandsParam]
  );
  const priceRangeId = searchParams.get('price') || 'all';
  const minRating = Number(searchParams.get('rating') || 0);
  const inStockOnly = searchParams.get('stock') === '1';
  const searchQuery = searchParams.get('q') || '';
  const sortBy = searchParams.get('sort') || 'featured';

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    closeDrawerRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileFiltersOpen]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === '0' || value === 'featured') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key === 'category') {
      next.delete('brand');
    }
    setSearchParams(next);
  };

  const toggleBrand = (brand) => {
    const nextBrands = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    updateParam('brand', nextBrands.join(','));
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedBrands.length > 0 ||
    priceRangeId !== 'all' ||
    minRating > 0 ||
    inStockOnly ||
    searchQuery !== '';

  const { categoryCounts, brands: availableBrands } = useMemo(
    () => computeFacetCounts(products, selectedCategory),
    [products, selectedCategory]
  );

  const filteredProducts = useMemo(
    () =>
      queryCatalog(products, {
        category: selectedCategory,
        brands: selectedBrands,
        priceRangeId,
        minRating,
        inStockOnly,
        query: searchQuery,
        sort: sortBy,
      }),
    [products, selectedCategory, selectedBrands, priceRangeId, minRating, inStockOnly, searchQuery, sortBy]
  );

  const renderFilterContent = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
        <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--text)]">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-[#9A3412] hover:underline min-h-[44px] px-2"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Department */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2.5">
          Department
        </h3>
        <div className="space-y-1">
          {MARKETPLACE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam('category', cat.id)}
                className={`w-full flex items-center justify-between rounded px-3 py-2 text-left text-xs min-h-[44px] ${
                  active
                    ? 'bg-[#131921] text-white font-semibold'
                    : 'text-[var(--text)] hover:bg-[var(--bg)]'
                }`}
              >
                <span className="truncate">{cat.label}</span>
                <span
                  className={`font-mono-tabular text-[11px] ${
                    active ? 'text-white/85' : 'text-[var(--muted)]'
                  }`}
                >
                  {categoryCounts[cat.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div className="pt-4 border-t border-[var(--border)]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2.5">
          Price Range
        </h3>
        <div className="space-y-1">
          {PRICE_RANGES.map((range) => {
            const active = priceRangeId === range.id;
            return (
              <button
                key={range.id}
                type="button"
                onClick={() => updateParam('price', range.id)}
                className={`w-full flex items-center justify-between rounded px-3 py-2 text-left text-xs min-h-[44px] ${
                  active
                    ? 'bg-[var(--bg)] font-semibold text-[var(--text)] border border-[var(--text)]/25'
                    : 'text-[var(--text)] hover:bg-[var(--bg)]'
                }`}
              >
                <span>{range.label}</span>
                {active && <Check className="h-4 w-4 text-[var(--deal-green)]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rating */}
      <div className="pt-4 border-t border-[var(--border)]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2.5">
          Customer Rating
        </h3>
        <div className="space-y-1">
          {[4, 3, 0].map((threshold) => {
            const active = minRating === threshold;
            return (
              <button
                key={threshold}
                type="button"
                onClick={() => updateParam('rating', String(threshold))}
                className={`w-full flex items-center justify-between rounded px-3 py-2 text-left text-xs min-h-[44px] ${
                  active
                    ? 'bg-[var(--bg)] font-semibold text-[var(--text)] border border-[var(--text)]/25'
                    : 'text-[var(--text)] hover:bg-[var(--bg)]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {threshold === 0 ? (
                    'All Ratings'
                  ) : (
                    <>
                      <span>{threshold}.0</span>
                      <Star className="h-3.5 w-3.5 fill-[#B45309] text-[#B45309]" />
                      <span>&amp; above</span>
                    </>
                  )}
                </span>
                {active && <Check className="h-4 w-4 text-[var(--deal-green)]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Availability */}
      <div className="pt-4 border-t border-[var(--border)]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2.5">
          Availability
        </h3>
        <button
          type="button"
          role="checkbox"
          aria-checked={inStockOnly}
          onClick={() => updateParam('stock', inStockOnly ? '' : '1')}
          className={`w-full flex items-center justify-between rounded px-3 py-2 text-left text-xs min-h-[44px] ${
            inStockOnly
              ? 'bg-[var(--bg)] font-semibold text-[var(--text)] border border-[var(--text)]/25'
              : 'text-[var(--text)] hover:bg-[var(--bg)]'
          }`}
        >
          <span>In Stock Only</span>
          <span
            className={`inline-flex h-5 w-5 items-center justify-center rounded border ${
              inStockOnly
                ? 'bg-[#131921] border-[#131921] text-white'
                : 'border-[var(--border)] bg-white'
            }`}
          >
            {inStockOnly && <Check className="h-3.5 w-3.5" />}
          </span>
        </button>
      </div>

      {/* Brand */}
      {availableBrands.length > 0 && (
        <div className="pt-4 border-t border-[var(--border)]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2.5">
            Brand
          </h3>
          <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
            {availableBrands.map(([brand, count]) => {
              const checked = selectedBrands.includes(brand);
              return (
                <button
                  key={brand}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleBrand(brand)}
                  className={`w-full flex items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-xs min-h-[44px] ${
                    checked ? 'bg-[var(--bg)] font-semibold' : 'hover:bg-[var(--bg)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'bg-[#131921] border-[#131921] text-white'
                          : 'border-[var(--muted)] bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate">{brand}</span>
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[var(--muted)]">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const activeCategoryLabel =
    MARKETPLACE_CATEGORIES.find((c) => c.id === selectedCategory)?.label || 'All Departments';

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono-tabular uppercase tracking-wider text-[var(--muted)]">
            Marketplace Catalog
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">
            {searchQuery ? `Search: "${searchQuery}"` : activeCategoryLabel}
          </h1>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-md border border-red-300 bg-white p-6 text-center space-y-3">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Desktop Left Sidebar */}
        <aside
          aria-label="Catalog filters"
          className="hidden lg:block lg:col-span-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-5 sticky top-32"
        >
          {renderFilterContent()}
        </aside>

        {/* Right Column */}
        <div className="lg:col-span-9 space-y-4">
          {/* Sort & Active Filter Bar */}
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden btn-tactile inline-flex items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface-alt)] px-3.5 min-h-[44px] text-xs font-semibold"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>

              <div className="text-sm">
                <span className="font-bold tabular-nums">{filteredProducts.length}</span>{' '}
                <span className="text-[var(--muted)]">
                  {filteredProducts.length === 1 ? 'result' : 'results'}
                </span>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-[#9A3412] hover:underline min-h-[44px] px-2"
                >
                  Clear all filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-xs font-medium text-[var(--muted)]">
                Sort by:
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="rounded border border-[var(--border)] bg-[var(--surface-alt)] px-3 min-h-[44px] text-xs font-semibold text-[var(--text)] outline-none cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 9 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 rounded-md bg-[var(--surface)] border border-[var(--border)] animate-pulse"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
              <p className="text-base font-semibold">No products match your selected filters.</p>
              <p className="text-sm text-[var(--muted)]">
                Try clearing one or more filters to browse all 8 departments.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-5 min-h-[44px] text-sm font-bold"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-start"
          onClick={() => setMobileFiltersOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-filter-title"
        >
          <div
            className="w-80 max-w-[85vw] h-full bg-white p-5 overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border)]">
              <span id="mobile-filter-title" className="font-bold text-base">
                Filter Catalog
              </span>
              <button
                ref={closeDrawerRef}
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="h-11 w-11 inline-flex items-center justify-center rounded hover:bg-[var(--bg)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderFilterContent()}
          </div>
        </div>
      )}
    </main>
  );
}
