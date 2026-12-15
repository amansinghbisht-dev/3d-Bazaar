import { Link } from 'react-router-dom';
import { Check, Heart, ShoppingCart, Star } from 'lucide-react';
import { formatPrice } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted, getCartQty } = useStore();
  const wishlisted = isWishlisted(product.id);
  const inCartQty = getCartQty(product.id);

  return (
    <article className="product-card flex flex-col justify-between rounded-md border border-[var(--border)] bg-[var(--surface)] p-4">
      <div>
        <div className="relative aspect-[4/3] rounded bg-[var(--surface-alt)] border border-[var(--border)]/60 flex items-center justify-center p-3 overflow-hidden">
          {product.discountPercentage > 0 && (
            <span className="absolute top-2 left-2 z-10 rounded-sm bg-[var(--deal-green)] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-white">
              {product.discountPercentage}% OFF
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
            aria-pressed={wishlisted}
            className="btn-tactile absolute top-1.5 right-1.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[#DC2626]"
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
          </button>

          <Link
            to={`/product/${product.slug}`}
            className="flex h-full w-full items-center justify-center"
            aria-label={`View ${product.title}`}
          >
            <img
              src={product.thumbnail}
              alt={product.title}
              className="product-thumb max-h-full max-w-full object-contain"
            />
          </Link>
        </div>

        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <span className="truncate font-medium">{product.brand}</span>
            <span className="shrink-0 font-mono-tabular text-[11px] uppercase">{product.categoryLabel}</span>
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="flex items-start text-sm font-semibold leading-snug text-[var(--text)] hover:text-[#9A3412] line-clamp-2 min-h-[44px]"
          >
            {product.title}
          </Link>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-sm bg-[var(--deal-green)] px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">
            {product.rating.toFixed(1)}
            <Star className="h-3 w-3 fill-white text-white" />
          </span>
          <span className="text-xs text-[var(--muted)] tabular-nums">
            ({product.reviewCount > 0 ? `${product.reviewCount} reviews` : `${product.stock} in stock`})
          </span>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-[var(--border)] space-y-2.5">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-lg font-bold text-[var(--text)] tabular-nums">
            {formatPrice(product.price)}
          </span>
          {product.mrp > product.price && (
            <span className="text-xs text-[var(--muted)] line-through tabular-nums">
              {formatPrice(product.mrp)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => addToCart(product, 1, 'Standard Edition')}
          className="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-3 min-h-[44px] text-xs font-semibold"
        >
          {inCartQty > 0 ? (
            <>
              <Check className="h-4 w-4" />
              In Cart ({inCartQty}) · Add Another
            </>
          ) : (
            <>
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </>
          )}
        </button>
      </div>
    </article>
  );
}
