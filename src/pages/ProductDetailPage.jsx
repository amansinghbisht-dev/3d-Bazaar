import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { extractIdFromSlug, fetchProductById } from '../services/api.js';
import { formatPrice } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

const EDITION_OPTIONS = [
  { id: 'standard', label: 'Standard Edition', priceDelta: 0 },
  { id: 'pro-care', label: 'With 2-Year Extended Care', priceDelta: 999 },
];

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    products,
    loading: catalogLoading,
    addToCart,
    toggleWishlist,
    isWishlisted,
    recordRecentlyViewed,
  } = useStore();

  const [directProduct, setDirectProduct] = useState(null);
  const [directLoading, setDirectLoading] = useState(false);
  const [directError, setDirectError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [editionId, setEditionId] = useState('standard');

  const productFromCatalog = useMemo(
    () => products.find((p) => p.slug === slug) || null,
    [products, slug]
  );

  const product = productFromCatalog || directProduct;

  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
    setEditionId('standard');
    setDirectError('');

    if (productFromCatalog) {
      recordRecentlyViewed(productFromCatalog.id);
      return;
    }

    if (!catalogLoading && !productFromCatalog) {
      const id = extractIdFromSlug(slug);
      if (!id) {
        setDirectError('Product not found.');
        return;
      }
      const controller = new AbortController();
      setDirectLoading(true);
      fetchProductById(id, controller.signal)
        .then((item) => {
          setDirectProduct(item);
          recordRecentlyViewed(item.id);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setDirectError(err.message || 'Product not found.');
        })
        .finally(() => setDirectLoading(false));

      return () => controller.abort();
    }
  }, [slug, catalogLoading, productFromCatalog, recordRecentlyViewed]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.category === product.category && p.id !== product.id)
      .slice(0, 4);
  }, [products, product]);

  if ((catalogLoading && !product) || directLoading) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 h-96 rounded-md bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
          <div className="lg:col-span-6 h-96 rounded-md bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        </div>
      </main>
    );
  }

  if (directError || !product) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 text-center space-y-4">
        <h1 className="text-2xl font-bold">Product Unavailable</h1>
        <p className="text-sm text-[var(--muted)]">{directError || 'This item could not be located.'}</p>
        <Link
          to="/catalog"
          className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] text-[var(--accent-ink)] px-5 min-h-[44px] text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </main>
    );
  }

  const activeEdition = EDITION_OPTIONS.find((e) => e.id === editionId) || EDITION_OPTIONS[0];
  const effectivePrice = Number((product.price + activeEdition.priceDelta).toFixed(2));
  const wishlisted = isWishlisted(product.id);
  const images = product.images.length > 0 ? product.images : [product.thumbnail];
  const mainImage = images[activeImageIdx] || product.thumbnail;

  const handleAdd = (openDrawer) => {
    addToCart(
      { ...product, price: effectivePrice },
      quantity,
      activeEdition.label,
      openDrawer
    );
  };

  const handleBuyNow = () => {
    addToCart({ ...product, price: effectivePrice }, quantity, activeEdition.label, false);
    navigate('/checkout');
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
        <Link to="/" className="hover:text-[var(--text)] inline-flex items-center min-h-[44px]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <Link
          to={`/catalog?category=${product.category}`}
          className="hover:text-[var(--text)] inline-flex items-center min-h-[44px]"
        >
          {product.categoryLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <span className="font-medium text-[var(--text)] truncate max-w-xs">{product.title}</span>
      </nav>

      {/* Main Detail Card */}
      <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-[4/3] rounded-md border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center p-6 overflow-hidden">
              {product.discountPercentage > 0 && (
                <span className="absolute top-3 left-3 rounded-sm bg-[var(--deal-green)] px-2.5 py-1 font-mono-tabular text-xs font-bold text-white">
                  {product.discountPercentage}% OFF
                </span>
              )}
              <img
                src={mainImage}
                alt={product.title}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            {images.length > 1 && (
              <div className="flex flex-wrap gap-2.5">
                {images.map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View angle ${idx + 1} of ${product.title}`}
                    className={`h-16 w-16 rounded border p-1.5 bg-[var(--surface-alt)] ${
                      idx === activeImageIdx
                        ? 'border-[#131921] ring-2 ring-[var(--accent)]'
                        : 'border-[var(--border)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase & Specs Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2 border-b border-[var(--border)] pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#9A3412]">
                  {product.brand} · {product.categoryLabel}
                </span>
                <span className="font-mono-tabular text-[var(--muted)]">SKU: {product.sku}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{product.title}</h1>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-1 rounded-sm bg-[var(--deal-green)] px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                  {product.rating.toFixed(1)}
                  <Star className="h-3.5 w-3.5 fill-white text-white" />
                </span>
                <span className="text-xs text-[var(--muted)]">
                  {product.reviewCount} verified reviews
                </span>
                <span className="text-xs font-semibold text-[var(--deal-green)]">
                  {product.availabilityStatus} ({product.stock} available)
                </span>
              </div>
            </div>

            {/* Pricing Block */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-bold text-[var(--text)] tabular-nums">
                  {formatPrice(effectivePrice)}
                </span>
                {product.mrp > product.price && (
                  <span className="text-base text-[var(--muted)] line-through tabular-nums">
                    {formatPrice(product.mrp + activeEdition.priceDelta)}
                  </span>
                )}
                {product.savings > 0 && (
                  <span className="text-xs font-bold text-[var(--deal-green)]">
                    Save {formatPrice(product.savings)}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--muted)]">
                Inclusive of all taxes (GST) · Free Pan-India delivery on orders above ₹499
              </p>
            </div>

            <p className="text-sm text-[var(--text)] leading-relaxed">{product.description}</p>

            {/* Edition / Protection Selector */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                Select Option
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {EDITION_OPTIONS.map((opt) => {
                  const active = editionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditionId(opt.id)}
                      className={`btn-tactile flex items-center justify-between rounded border px-3.5 py-2.5 text-left text-xs min-h-[48px] ${
                        active
                          ? 'border-[#131921] bg-[var(--bg)] font-bold'
                          : 'border-[var(--border)] bg-white hover:border-[var(--muted)]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="font-mono-tabular">
                        {opt.priceDelta === 0 ? 'Included' : `+${formatPrice(opt.priceDelta)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Primary Actions */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-[var(--border)] rounded bg-[var(--surface-alt)]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="btn-tactile inline-flex h-11 w-11 items-center justify-center hover:bg-[var(--border)]/40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 font-mono-tabular text-sm font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock || 20), q + 1))}
                    aria-label="Increase quantity"
                    className="btn-tactile inline-flex h-11 w-11 items-center justify-center hover:bg-[var(--border)]/40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleAdd(true)}
                  className="btn-tactile flex-1 min-w-[170px] inline-flex items-center justify-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-5 min-h-[48px] text-sm font-bold"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Add to Cart
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="btn-tactile flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 rounded bg-[#131921] hover:bg-[#232F3E] text-white px-5 min-h-[48px] text-sm font-bold"
                >
                  <Zap className="h-4 w-4 text-[var(--accent)]" />
                  Buy Now
                </button>
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className="btn-tactile inline-flex items-center gap-2 rounded border border-[var(--border)] bg-white hover:bg-[var(--bg)] px-4 min-h-[44px] text-xs font-semibold"
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
                {wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
            </div>

            {/* Service Guarantees */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[var(--border)] text-xs">
              <div className="flex items-start gap-2">
                <Truck className="h-4 w-4 text-[var(--deal-green)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Shipping</div>
                  <div className="text-[var(--muted)]">{product.shippingInformation}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Warranty</div>
                  <div className="text-[var(--muted)]">{product.warrantyInformation}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <RotateCcw className="h-4 w-4 text-[#9A3412] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Returns</div>
                  <div className="text-[var(--muted)]">{product.returnPolicy}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Specifications & Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold mb-4">Technical Specifications</h2>
          <dl className="divide-y divide-[var(--border)] text-sm">
            {[
              ['Brand', product.brand],
              ['Department', product.categoryLabel],
              ['SKU', product.sku],
              ['Weight', product.weight],
              ['Dimensions', product.dimensions],
              ['Warranty', product.warrantyInformation],
              ['Return Policy', product.returnPolicy],
            ].map(([label, val]) => (
              <div key={label} className="py-2.5 flex justify-between gap-4">
                <dt className="text-[var(--muted)]">{label}</dt>
                <dd className="font-medium text-right">{val}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-7 rounded-md border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold mb-4">
            Verified Customer Reviews ({product.reviews.length})
          </h2>
          {product.reviews.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No customer reviews recorded yet for this item.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {product.reviews.map((rev, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-sm bg-[var(--deal-green)] px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
                        {rev.rating}
                        <Star className="h-3 w-3 fill-white text-white" />
                      </span>
                      <span className="text-sm font-semibold">{rev.reviewerName}</span>
                    </div>
                    <span className="text-xs text-[var(--muted)] inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5 text-[var(--deal-green)]" />
                      Verified Buyer
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text)]">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-bold">More in {product.categoryLabel}</h2>
            <Link
              to={`/catalog?category=${product.category}`}
              className="text-xs font-semibold text-[#9A3412] hover:underline min-h-[44px] inline-flex items-center"
            >
              View Department
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
