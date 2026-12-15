import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Command, Heart, Search, ShoppingCart } from 'lucide-react';
import { MARKETPLACE_CATEGORIES } from '../services/api.js';
import { formatPrice, queryCatalog } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';

export default function Header() {
  const {
    products,
    loading,
    cartSummary,
    wishlist,
    setCartDrawerOpen,
    cartTriggerRef,
    setCommandPaletteOpen,
  } = useStore();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [searchCategory, setSearchCategory] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const searchWrapperRef = useRef(null);

  const activeDepartment =
    location.pathname === '/catalog' ? searchParams.get('category') || 'all' : null;

  useEffect(() => {
    setSuggestionsOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSuggestionsOpen(false);
      }
    };
    const onClickOutside = (e) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        setSuggestionsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const liveSuggestions = useMemo(() => {
    const results = queryCatalog(products, {
      category: searchCategory,
      query: searchInput,
    });
    return results.slice(0, 7);
  }, [products, searchCategory, searchInput]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCategory !== 'all') params.set('category', searchCategory);
    if (searchInput.trim()) params.set('q', searchInput.trim());
    setSuggestionsOpen(false);
    navigate(`/catalog${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="bg-[var(--nav-bg)] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap lg:flex-nowrap items-center gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0 min-h-[44px] pr-2 text-white hover:opacity-95"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">
              K
            </span>
            <span className="text-lg font-bold tracking-tight">
              KARTLINE<span className="text-[var(--accent)]">.in</span>
            </span>
          </Link>

          {/* Search Bar with Category Filter + Live Suggestions */}
          <div ref={searchWrapperRef} className="relative order-3 lg:order-2 w-full lg:flex-1">
            <form
              onSubmit={handleSearchSubmit}
              className="flex w-full rounded-md overflow-hidden bg-white text-[var(--text)] focus-within:ring-2 focus-within:ring-[var(--accent)]"
            >
              <label htmlFor="header-category" className="sr-only">
                Search department
              </label>
              <select
                id="header-category"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="hidden sm:block bg-[#E5E7EB] border-r border-[#D1D5DB] px-3 text-xs font-medium text-[var(--text)] min-h-[44px] max-w-[150px] truncate cursor-pointer outline-none"
              >
                {MARKETPLACE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortLabel}
                  </option>
                ))}
              </select>

              <label htmlFor="header-search" className="sr-only">
                Search marketplace products
              </label>
              <input
                id="header-search"
                type="search"
                value={searchInput}
                onFocus={() => setSuggestionsOpen(true)}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setSuggestionsOpen(true);
                }}
                placeholder="Search smartphones, laptops, watches, home decor…"
                className="flex-1 min-w-0 px-3.5 text-sm min-h-[44px] outline-none bg-white text-[var(--text)]"
              />

              <button
                type="submit"
                aria-label="Search marketplace"
                className="btn-tactile inline-flex items-center justify-center bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-4 min-h-[44px] min-w-[44px] font-semibold"
              >
                <Search className="h-5 w-5" />
              </button>
            </form>

            {/* Instant Search Suggestions */}
            {suggestionsOpen && !loading && (
              <div
                role="listbox"
                aria-label="Live search suggestions"
                className="absolute left-0 right-0 top-full mt-1 rounded-md border border-[var(--border)] bg-white text-[var(--text)] shadow-xl z-50 overflow-hidden"
              >
                <div className="flex items-center justify-between px-3 py-2 bg-[var(--surface-alt)] border-b border-[var(--border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  <span>{searchInput.trim() ? 'Matching Products' : 'Popular Across Departments'}</span>
                  <button
                    type="button"
                    onClick={() => setSuggestionsOpen(false)}
                    className="text-[var(--muted)] hover:text-[var(--text)] px-2 py-1"
                  >
                    Esc
                  </button>
                </div>
                {liveSuggestions.length > 0 ? (
                  <div className="divide-y divide-[var(--border)] max-h-80 overflow-y-auto">
                    {liveSuggestions.map((item) => (
                      <Link
                        key={item.id}
                        to={`/product/${item.slug}`}
                        onClick={() => setSuggestionsOpen(false)}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--bg)] min-h-[48px]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.thumbnail}
                            alt=""
                            className="h-9 w-9 rounded object-contain bg-[var(--surface-alt)] border border-[var(--border)] p-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[var(--text)] truncate">{item.title}</div>
                            <div className="text-xs text-[var(--muted)] truncate">
                              {item.brand} · {item.categoryLabel}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-[var(--text)] tabular-nums">
                            {formatPrice(item.price)}
                          </div>
                          {item.discountPercentage > 0 && (
                            <div className="text-[11px] font-semibold text-[var(--deal-green)]">
                              {item.discountPercentage}% OFF
                            </div>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-sm text-[var(--muted)] text-center">
                    No matching items for &ldquo;{searchInput}&rdquo;
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Command Palette, Wishlist & Cart */}
          <div className="order-2 lg:order-3 ml-auto lg:ml-0 flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-command-palette="true"
              aria-keyshortcuts="Control+K Meta+K"
              onClick={() => setCommandPaletteOpen(true)}
              className="btn-tactile hidden lg:inline-flex items-center gap-1.5 rounded border border-white/20 bg-white/10 hover:bg-white/20 px-2.5 min-h-[44px] text-xs font-medium text-white"
              aria-label="Quick jump palette Ctrl+K"
            >
              <Command className="h-3.5 w-3.5" />
              <span>Ctrl+K</span>
            </button>

            <Link
              to="/wishlist"
              className="btn-tactile inline-flex items-center gap-2 rounded px-3 min-h-[44px] min-w-[44px] text-xs sm:text-sm font-medium text-white hover:bg-white/10"
              aria-label={`Wishlist with ${wishlist.length} items`}
            >
              <Heart className={`h-5 w-5 ${wishlist.length > 0 ? 'fill-[#FF9900] text-[#FF9900]' : ''}`} />
              <span className="hidden sm:inline">Wishlist</span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono-tabular text-xs">
                {wishlist.length}
              </span>
            </Link>

            <button
              ref={cartTriggerRef}
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="btn-tactile inline-flex items-center gap-2 rounded bg-white/10 hover:bg-white/20 px-3 sm:px-3.5 min-h-[44px] min-w-[44px] text-xs sm:text-sm font-semibold text-white"
              aria-label={`Open shopping cart with ${cartSummary.itemCount} items`}
            >
              <ShoppingCart className="h-5 w-5 text-[var(--accent)]" />
              <span className="hidden sm:inline">Cart</span>
              <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 font-mono-tabular text-xs font-bold text-[var(--accent-ink)]">
                {cartSummary.itemCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Department Navigation Bar */}
      <nav aria-label="Departments" className="bg-[var(--nav-sub)] text-white border-t border-white/10">
        <div className="mx-auto max-w-[1440px] flex items-center gap-1 overflow-x-auto px-4 sm:px-6 py-1.5 shelf-scroll">
          {MARKETPLACE_CATEGORIES.map((cat) => {
            const active = activeDepartment === cat.id;
            const to = cat.id === 'all' ? '/catalog' : `/catalog?category=${cat.id}`;
            return (
              <Link
                key={cat.id}
                to={to}
                className={`btn-tactile shrink-0 rounded px-3 min-h-[44px] md:min-h-[36px] inline-flex items-center text-xs font-medium whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                    : 'text-white hover:bg-white/10'
                }`}
              >
                {cat.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
