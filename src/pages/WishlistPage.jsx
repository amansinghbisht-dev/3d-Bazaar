import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingCart, Star, Trash2 } from 'lucide-react';
import { formatPrice } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, clearWishlist, addToCart } = useStore();

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <p className="text-xs font-mono-tabular uppercase tracking-wider text-[var(--muted)]">
            Saved Items
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">
            Your Wishlist ({wishlist.length})
          </h1>
        </div>
        {wishlist.length > 0 && (
          <button
            type="button"
            onClick={clearWishlist}
            className="btn-tactile inline-flex items-center gap-2 rounded border border-[var(--border)] bg-white hover:bg-[var(--bg)] px-4 min-h-[44px] text-xs font-semibold"
          >
            <Trash2 className="h-4 w-4" />
            Clear Wishlist
          </button>
        )}
      </div>

      {wishlist.length === 0 ? (
        <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-4">
          <div className="mx-auto h-14 w-14 rounded-full bg-[var(--surface-alt)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)]">
            <Heart className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold">No saved products yet</h2>
          <p className="text-sm text-[var(--muted)] max-w-md mx-auto">
            Tap the heart icon on any item across our 8 departments to compare prices and save favorites for later.
          </p>
          <Link
            to="/catalog"
            className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-5 min-h-[44px] text-sm font-bold"
          >
            Explore Catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {wishlist.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-md border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div>
                <Link
                  to={`/product/${item.slug}`}
                  className="aspect-[4/3] rounded bg-[var(--surface-alt)] border border-[var(--border)]/60 flex items-center justify-center p-3"
                >
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="max-h-full max-w-full object-contain"
                  />
                </Link>

                <div className="mt-3 space-y-1">
                  <div className="text-xs text-[var(--muted)]">{item.brand}</div>
                  <Link
                    to={`/product/${item.slug}`}
                    className="block text-sm font-semibold text-[var(--text)] hover:underline line-clamp-2"
                  >
                    {item.title}
                  </Link>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 rounded-sm bg-[var(--deal-green)] px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
                      {Number(item.rating || 0).toFixed(1)}
                      <Star className="h-3 w-3 fill-white text-white" />
                    </span>
                    <span className="text-base font-bold tabular-nums">{formatPrice(item.price)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border)] flex gap-2">
                <button
                  type="button"
                  onClick={() => addToCart(item, 1, 'Standard Edition', true)}
                  className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-3 min-h-[44px] text-xs font-bold"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Move to Cart
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(item)}
                  aria-label={`Remove ${item.title} from wishlist`}
                  className="btn-tactile inline-flex h-11 w-11 items-center justify-center rounded border border-[var(--border)] hover:bg-[var(--bg)] text-[var(--muted)] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
