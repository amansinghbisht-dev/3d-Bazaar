import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { formatPrice } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';

export default function CartDrawer() {
  const {
    cart,
    cartSummary,
    cartDrawerOpen,
    closeCartDrawer,
    updateCartQuantity,
    removeFromCart,
    prefs,
  } = useStore();

  const navigate = useNavigate();
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!cartDrawerOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeCartDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartDrawerOpen, closeCartDrawer]);

  if (!cartDrawerOpen) return null;

  const progressPct = Math.min(
    100,
    Math.round((cartSummary.subtotal / cartSummary.freeShippingThreshold) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
      onClick={closeCartDrawer}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        className={`w-full max-w-md h-full bg-[var(--surface)] text-[var(--text)] flex flex-col shadow-2xl ${
          prefs.reducedMotion ? '' : 'transition-transform duration-200 ease-out'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4 bg-[var(--nav-bg)] text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[var(--accent)]" />
            <h2 id="cart-drawer-title" className="text-base font-bold">
              Shopping Cart ({cartSummary.itemCount})
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeCartDrawer}
            aria-label="Close shopping cart"
            className="btn-tactile inline-flex h-11 w-11 items-center justify-center rounded hover:bg-white/10 text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {cart.length > 0 && (
          <div className="border-b border-[var(--border)] bg-[var(--surface-alt)] px-5 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
              <Truck className="h-4 w-4 text-[var(--deal-green)] shrink-0" />
              {cartSummary.freeShippingUnlocked ? (
                <span className="text-[var(--deal-green)] font-semibold">
                  You unlocked Free Pan-India Delivery!
                </span>
              ) : (
                <span>
                  Add <strong>{formatPrice(cartSummary.remainingForFreeShipping)}</strong> more for Free Delivery
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
              <div
                className="h-full bg-[var(--deal-green)]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="h-14 w-14 rounded-full bg-[var(--surface-alt)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold">Your cart is empty</p>
                <p className="text-sm text-[var(--muted)] mt-1">
                  Explore smartphones, laptops, watches, and everyday gear.
                </p>
              </div>
              <Link
                to="/catalog"
                onClick={closeCartDrawer}
                className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-5 min-h-[44px] text-sm font-bold"
              >
                Browse Catalog
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variantKey}
                className="flex gap-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={closeCartDrawer}
                  className="h-20 w-20 shrink-0 rounded bg-[var(--surface-alt)] border border-[var(--border)] p-1.5 flex items-center justify-center"
                >
                  <img src={item.image} alt={item.title} className="max-h-full max-w-full object-contain" />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeCartDrawer}
                        className="text-sm font-semibold leading-snug text-[var(--text)] hover:underline line-clamp-2"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantKey)}
                        aria-label={`Remove ${item.title}`}
                        className="btn-tactile inline-flex h-11 w-11 -mr-2 -mt-2 shrink-0 items-center justify-center rounded text-[var(--muted)] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      {item.brand} · {item.variantLabel}
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-[var(--border)] rounded bg-[var(--surface-alt)]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.variantKey, item.quantity - 1)}
                        aria-label={`Decrease quantity of ${item.title}`}
                        className="btn-tactile inline-flex h-11 w-11 items-center justify-center text-[var(--text)] hover:bg-[var(--border)]/40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 font-mono-tabular text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.variantKey, item.quantity + 1)}
                        aria-label={`Increase quantity of ${item.title}`}
                        className="btn-tactile inline-flex h-11 w-11 items-center justify-center text-[var(--text)] hover:bg-[var(--border)]/40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-bold tabular-nums">
                        {formatPrice(item.price * item.quantity)}
                      </div>
                      {item.mrp > item.price && (
                        <div className="text-[11px] text-[var(--muted)] line-through tabular-nums">
                          {formatPrice(item.mrp * item.quantity)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout Action */}
        {cart.length > 0 && (
          <div className="border-t border-[var(--border)] bg-[var(--surface-alt)] px-5 py-4 space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Subtotal</span>
                <span className="font-bold tabular-nums">{formatPrice(cartSummary.subtotal)}</span>
              </div>
              {cartSummary.totalSavings > 0 && (
                <div className="flex justify-between text-xs font-semibold text-[var(--deal-green)]">
                  <span>Total MRP Savings</span>
                  <span className="tabular-nums">-{formatPrice(cartSummary.totalSavings)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-[var(--muted)]">
                <span>Delivery</span>
                <span>{cartSummary.freeShippingUnlocked ? 'FREE' : formatPrice(49)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                closeCartDrawer();
                navigate('/checkout');
              }}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-5 min-h-[48px] text-sm font-bold"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
