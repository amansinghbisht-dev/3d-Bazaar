import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { fetchMarketplaceCatalog } from '../services/api.js';
import {
  ADMIN_STORAGE_KEYS,
  createAdminProduct,
  deleteAdminOrCatalogProduct,
  getAdminProducts,
  getDeletedProductIds,
  getProductOverrides,
  updateAdminOrCatalogProduct,
} from '../services/adminStorage.js';

const STORAGE_KEYS = {
  cart: 'kartline_cart_v2',
  wishlist: 'kartline_wishlist_v2',
  prefs: 'kartline_prefs_v2',
  checkoutDraft: 'kartline_checkout_draft_v2',
  recent: 'kartline_recent_v2',
};

function readJsonStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

const DEFAULT_CHECKOUT_DRAFT = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  landmark: '',
  city: '',
  state: 'Karnataka',
  pinCode: '',
  deliveryTier: 'standard',
  paymentMethod: 'upi',
};

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [adminProducts, setAdminProducts] = useState(() => getAdminProducts());
  const [productOverrides, setProductOverrides] = useState(() => getProductOverrides());
  const [deletedProductIds, setDeletedProductIds] = useState(() => getDeletedProductIds());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cart, setCart] = useState(() => readJsonStorage(STORAGE_KEYS.cart, []));
  const [wishlist, setWishlist] = useState(() => readJsonStorage(STORAGE_KEYS.wishlist, []));
  const [recentIds, setRecentIds] = useState(() => readJsonStorage(STORAGE_KEYS.recent, []));
  const [prefs, setPrefs] = useState(() => readJsonStorage(STORAGE_KEYS.prefs, { reducedMotion: false }));
  const [checkoutDraft, setCheckoutDraft] = useState(() =>
    readJsonStorage(STORAGE_KEYS.checkoutDraft, DEFAULT_CHECKOUT_DRAFT)
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const cartTriggerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const loadCatalog = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const items = await fetchMarketplaceCatalog(signal);
      setCatalogProducts(items);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Unable to load marketplace catalog');
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal);
    return () => controller.abort();
  }, [loadCatalog]);

  // Persist domain state
  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.cart, cart);
  }, [cart]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.wishlist, wishlist);
  }, [wishlist]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.recent, recentIds);
  }, [recentIds]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.prefs, prefs);
    document.documentElement.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
  }, [prefs]);

  useEffect(() => {
    writeJsonStorage(STORAGE_KEYS.checkoutDraft, checkoutDraft);
  }, [checkoutDraft]);

  // Cross-tab synchronization
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEYS.cart) setCart(readJsonStorage(STORAGE_KEYS.cart, []));
      if (e.key === STORAGE_KEYS.wishlist) setWishlist(readJsonStorage(STORAGE_KEYS.wishlist, []));
      if (e.key === STORAGE_KEYS.prefs) setPrefs(readJsonStorage(STORAGE_KEYS.prefs, { reducedMotion: false }));
      if (e.key === ADMIN_STORAGE_KEYS.adminProducts) setAdminProducts(getAdminProducts());
      if (e.key === ADMIN_STORAGE_KEYS.productOverrides) setProductOverrides(getProductOverrides());
      if (e.key === ADMIN_STORAGE_KEYS.deletedProductIds) setDeletedProductIds(getDeletedProductIds());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Global Ctrl+K / Cmd+K command palette shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((message) => {
    setToastMsg(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3200);
  }, []);

  const products = useMemo(() => {
    const deletedSet = new Set(deletedProductIds);
    return [...adminProducts, ...catalogProducts]
      .filter((p) => !deletedSet.has(p.id))
      .map((p) => {
        const override = productOverrides[String(p.id)];
        return override ? { ...p, ...override } : p;
      });
  }, [adminProducts, catalogProducts, deletedProductIds, productOverrides]);

  const addAdminProductItem = useCallback(
    (input) => {
      const created = createAdminProduct(input);
      setAdminProducts(getAdminProducts());
      showToast(`Added "${created.title}" to catalog`);
      return created;
    },
    [showToast]
  );

  const updateProductItem = useCallback(
    (productId, input) => {
      const existing = products.find((p) => p.id === productId) || {};
      const updated = updateAdminOrCatalogProduct(productId, input, existing);
      setAdminProducts(getAdminProducts());
      setProductOverrides(getProductOverrides());
      showToast(`Updated "${updated.title}"`);
      return updated;
    },
    [products, showToast]
  );

  const deleteProductItem = useCallback(
    (productId, title) => {
      deleteAdminOrCatalogProduct(productId);
      setAdminProducts(getAdminProducts());
      setDeletedProductIds(getDeletedProductIds());
      showToast(title ? `Removed "${title}" from catalog` : 'Product removed from catalog');
    },
    [showToast]
  );

  const addToCart = useCallback(
    (product, quantity = 1, variantLabel = 'Standard Edition', openDrawer = false) => {
      const variantKey = `${product.id}::${variantLabel}`;
      setCart((prev) => {
        const existing = prev.find((item) => item.variantKey === variantKey);
        if (existing) {
          return prev.map((item) =>
            item.variantKey === variantKey
              ? { ...item, quantity: Math.min(99, item.quantity + quantity) }
              : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            slug: product.slug,
            variantKey,
            variantLabel,
            title: product.title,
            brand: product.brand,
            price: product.price,
            mrp: product.mrp,
            discountPercentage: product.discountPercentage,
            image: product.thumbnail,
            quantity,
          },
        ];
      });
      if (openDrawer) {
        setCartDrawerOpen(true);
      } else {
        showToast(`Added "${product.title}" to cart`);
      }
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((variantKey, nextQty) => {
    setCart((prev) => {
      if (nextQty <= 0) {
        return prev.filter((item) => item.variantKey !== variantKey);
      }
      return prev.map((item) =>
        item.variantKey === variantKey ? { ...item, quantity: Math.min(99, nextQty) } : item
      );
    });
  }, []);

  const removeFromCart = useCallback((variantKey) => {
    setCart((prev) => prev.filter((item) => item.variantKey !== variantKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (product) => {
      setWishlist((prev) => {
        const exists = prev.some((item) => item.id === product.id);
        if (exists) {
          showToast(`Removed "${product.title}" from wishlist`);
          return prev.filter((item) => item.id !== product.id);
        }
        showToast(`Saved "${product.title}" to wishlist`);
        return [
          {
            id: product.id,
            slug: product.slug,
            title: product.title,
            brand: product.brand,
            category: product.category,
            categoryLabel: product.categoryLabel,
            price: product.price,
            mrp: product.mrp,
            discountPercentage: product.discountPercentage,
            rating: product.rating,
            reviewCount: product.reviewCount,
            stock: product.stock,
            thumbnail: product.thumbnail,
          },
          ...prev,
        ];
      });
    },
    [showToast]
  );

  const clearWishlist = useCallback(() => {
    setWishlist([]);
    showToast('Wishlist cleared');
  }, [showToast]);

  const recordRecentlyViewed = useCallback((productId) => {
    if (!productId) return;
    setRecentIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setPrefs((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }));
  }, []);

  const closeCartDrawer = useCallback(() => {
    setCartDrawerOpen(false);
    requestAnimationFrame(() => {
      cartTriggerRef.current?.focus();
    });
  }, []);

  const cartSummary = useMemo(() => {
    let itemCount = 0;
    let subtotal = 0;
    let mrpTotal = 0;
    for (const item of cart) {
      itemCount += item.quantity;
      subtotal += item.price * item.quantity;
      mrpTotal += (item.mrp || item.price) * item.quantity;
    }
    const totalSavings = Math.max(0, Math.round(mrpTotal - subtotal));
    const freeShippingThreshold = 499;
    const remainingForFreeShipping = Math.max(0, Math.round(freeShippingThreshold - subtotal));
    return {
      itemCount,
      subtotal: Math.round(subtotal),
      mrpTotal: Math.round(mrpTotal),
      totalSavings,
      freeShippingThreshold,
      remainingForFreeShipping,
      freeShippingUnlocked: subtotal >= freeShippingThreshold || subtotal === 0,
    };
  }, [cart]);

  const value = useMemo(
    () => ({
      products,
      loading,
      error,
      reloadCatalog: loadCatalog,
      addAdminProductItem,
      updateProductItem,
      deleteProductItem,
      cart,
      cartSummary,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      wishlist,
      toggleWishlist,
      clearWishlist,
      isWishlisted: (id) => wishlist.some((w) => w.id === id),
      getCartQty: (id) =>
        cart.filter((item) => item.id === id).reduce((sum, item) => sum + item.quantity, 0),
      recentIds,
      recordRecentlyViewed,
      prefs,
      toggleReducedMotion,
      checkoutDraft,
      setCheckoutDraft,
      cartDrawerOpen,
      setCartDrawerOpen,
      closeCartDrawer,
      cartTriggerRef,
      commandPaletteOpen,
      setCommandPaletteOpen,
      toastMsg,
      setToastMsg,
      showToast,
    }),
    [
      products,
      loading,
      error,
      loadCatalog,
      addAdminProductItem,
      updateProductItem,
      deleteProductItem,
      cart,
      cartSummary,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      wishlist,
      toggleWishlist,
      clearWishlist,
      recentIds,
      recordRecentlyViewed,
      prefs,
      toggleReducedMotion,
      checkoutDraft,
      cartDrawerOpen,
      closeCartDrawer,
      commandPaletteOpen,
      toastMsg,
      showToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
