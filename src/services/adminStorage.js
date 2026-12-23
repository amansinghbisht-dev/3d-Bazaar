import { MARKETPLACE_CATEGORIES } from './api.js';

export const ADMIN_STORAGE_KEYS = {
  adminProducts: 'kartline_admin_products_v2',
  productOverrides: 'kartline_product_overrides_v2',
  deletedProductIds: 'kartline_deleted_products_v2',
  orders: 'kartline_orders_v2',
};

const CATEGORY_LABEL_MAP = Object.fromEntries(
  MARKETPLACE_CATEGORIES.map((c) => [c.id, c.label])
);

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function slugifyTitle(text) {
  return String(text || 'product')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'product';
}

function formatCategoryLabel(category) {
  if (CATEGORY_LABEL_MAP[category]) return CATEGORY_LABEL_MAP[category];
  return String(category || 'General')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getAdminProducts() {
  const list = readStorage(ADMIN_STORAGE_KEYS.adminProducts, []);
  return Array.isArray(list) ? list : [];
}

export function saveAdminProducts(list) {
  writeStorage(ADMIN_STORAGE_KEYS.adminProducts, list);
}

export function getDeletedProductIds() {
  const ids = readStorage(ADMIN_STORAGE_KEYS.deletedProductIds, []);
  return Array.isArray(ids) ? ids : [];
}

export function saveDeletedProductIds(ids) {
  writeStorage(ADMIN_STORAGE_KEYS.deletedProductIds, ids);
}

export function getProductOverrides() {
  const map = readStorage(ADMIN_STORAGE_KEYS.productOverrides, {});
  return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
}

export function saveProductOverrides(map) {
  writeStorage(ADMIN_STORAGE_KEYS.productOverrides, map);
}

function buildNormalizedFields(input, existing = {}) {
  const title = String(input.title ?? existing.title ?? '').trim();
  const category = String(input.category ?? existing.category ?? 'mobile-accessories')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
  const categoryLabel =
    String(input.customCategoryLabel || '').trim() || formatCategoryLabel(category);
  const price = Math.max(1, Math.round(Number(input.price ?? existing.price ?? 0)));
  const discountPercentage = Math.min(
    100,
    Math.max(0, Math.round(Number(input.discountPercentage ?? existing.discountPercentage ?? 0)))
  );
  const mrp =
    discountPercentage > 0 && discountPercentage < 95
      ? Math.round(price / (1 - discountPercentage / 100))
      : price;
  const stock = Math.max(0, Math.floor(Number(input.stock ?? existing.stock ?? 0)));
  const sku = String(input.sku ?? existing.sku ?? '').trim()
    ? String(input.sku ?? existing.sku).trim().toUpperCase()
    : `KL-ADM-${Date.now().toString().slice(-5)}`;
  const hsnCode = String(input.hsnCode ?? existing.hsnCode ?? '').trim() || '8471';
  const rawGst = Number(input.gstRate ?? existing.gstRate);
  const gstRate = [0, 5, 12, 18, 28].includes(rawGst) ? rawGst : 18;
  const imageUrl = String(input.imageUrl ?? existing.thumbnail ?? '').trim();

  return {
    title,
    brand: String(input.brand ?? existing.brand ?? '').trim() || 'Kartline Select',
    category,
    categoryLabel,
    description: String(input.description ?? existing.description ?? '').trim(),
    price,
    mrp,
    savings: Math.max(0, mrp - price),
    discountPercentage,
    stock,
    availabilityStatus: stock > 0 ? 'In Stock' : 'Out of Stock',
    sku,
    hsnCode,
    gstRate,
    thumbnail: imageUrl,
    images: imageUrl
      ? [imageUrl, ...(Array.isArray(existing.images) ? existing.images.filter((img) => img !== imageUrl) : [])]
      : existing.images || [],
  };
}

/**
 * Normalizes and persists a newly created admin product using the exact shape
 * produced by src/services/api.js so Storefront, CatalogPage, and ProductDetailPage
 * work seamlessly.
 */
export function createAdminProduct(input) {
  const id = `adm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const fields = buildNormalizedFields(input);

  const normalized = {
    id,
    slug: `${slugifyTitle(fields.title)}-${id}`,
    ...fields,
    rating: 0,
    reviewCount: 0,
    reviews: [],
    weight: 'Standard',
    dimensions: 'Standard Fit',
    shippingInformation: 'Free Delivery above ₹499 · Pan-India Dispatch',
    warrantyInformation: '1 Year Brand Warranty in India',
    returnPolicy: '10-day easy replacement & return',
    minimumOrderQuantity: 1,
    tags: [fields.category, 'admin-added'],
    isAdminAdded: true,
    createdAt: new Date().toISOString(),
  };

  const existing = getAdminProducts();
  const next = [normalized, ...existing];
  saveAdminProducts(next);
  return normalized;
}

export function updateAdminOrCatalogProduct(productId, input, currentProduct = {}) {
  const adminList = getAdminProducts();
  const idx = adminList.findIndex((p) => p.id === productId);

  if (idx !== -1) {
    const existing = adminList[idx];
    const fields = buildNormalizedFields(input, existing);
    const updated = {
      ...existing,
      ...fields,
      updatedAt: new Date().toISOString(),
    };
    const next = [...adminList];
    next[idx] = updated;
    saveAdminProducts(next);
    return updated;
  }

  // Catalog product: store override keyed by productId
  const overrides = getProductOverrides();
  const fields = buildNormalizedFields(input, currentProduct);
  const updatedOverride = {
    ...fields,
    updatedAt: new Date().toISOString(),
  };
  saveProductOverrides({
    ...overrides,
    [String(productId)]: updatedOverride,
  });
  return { ...currentProduct, ...updatedOverride };
}

export function deleteAdminOrCatalogProduct(productId) {
  const adminList = getAdminProducts();
  const inAdmin = adminList.some((p) => p.id === productId);
  if (inAdmin) {
    saveAdminProducts(adminList.filter((p) => p.id !== productId));
  }
  const deletedIds = getDeletedProductIds();
  if (!deletedIds.includes(productId)) {
    saveDeletedProductIds([...deletedIds, productId]);
  }
}

// --- Orders Storage ---

export function getStoredOrders() {
  const list = readStorage(ADMIN_STORAGE_KEYS.orders, []);
  return Array.isArray(list) ? list : [];
}

export function saveStoredOrder(order) {
  const existing = getStoredOrders();
  const next = [order, ...existing];
  writeStorage(ADMIN_STORAGE_KEYS.orders, next);
  window.dispatchEvent(new CustomEvent('kartline-orders-updated'));
  return order;
}

export function getSampleDemoOrders() {
  return [
    {
      orderId: 'KL-2026-1041',
      orderDate: '2026-12-18T11:20:00.000Z',
      customerName: 'Rohan Rawat',
      customerState: 'Uttarakhand',
      customerGstin: '05AABCU9603R1ZM',
      paymentMethod: 'UPI',
      status: 'Paid',
      isDemo: true,
      shippingCost: 0,
      items: [
        {
          id: 'demo-1',
          title: 'Mechanical Keyboard 75% Wireless',
          sku: 'KL-KB-7501',
          hsnCode: '8471',
          gstRate: 18,
          quantity: 1,
          unitPrice: 5499,
          lineTotal: 5499,
        },
        {
          id: 'demo-2',
          title: 'Braided USB-C Fast Cable 2m',
          sku: 'KL-CB-201',
          hsnCode: '8544',
          gstRate: 18,
          quantity: 2,
          unitPrice: 499,
          lineTotal: 998,
        },
      ],
      totalAmount: 6497,
    },
    {
      orderId: 'KL-2026-1042',
      orderDate: '2026-12-19T15:45:00.000Z',
      customerName: 'Ananya Deshmukh',
      customerState: 'Maharashtra',
      customerGstin: '',
      paymentMethod: 'Card',
      status: 'Paid',
      isDemo: true,
      shippingCost: 0,
      items: [
        {
          id: 'demo-3',
          title: '27-inch QHD IPS Desk Monitor',
          sku: 'KL-MN-2700',
          hsnCode: '8528',
          gstRate: 28,
          quantity: 1,
          unitPrice: 24999,
          lineTotal: 24999,
        },
        {
          id: 'demo-4',
          title: 'Minimalist Felt Desk Mat',
          sku: 'KL-DM-112',
          hsnCode: '6304',
          gstRate: 12,
          quantity: 1,
          unitPrice: 1299,
          lineTotal: 1299,
        },
      ],
      totalAmount: 26298,
    },
    {
      orderId: 'KL-2026-1043',
      orderDate: '2026-12-20T09:10:00.000Z',
      customerName: 'Vikramaditya Nair',
      customerState: 'Karnataka',
      customerGstin: '29AAACN1234F1Z5',
      paymentMethod: 'NetBanking',
      status: 'Paid',
      isDemo: true,
      shippingCost: 0,
      items: [
        {
          id: 'demo-5',
          title: 'Ergonomic Aluminum Laptop Stand',
          sku: 'KL-LS-402',
          hsnCode: '7616',
          gstRate: 18,
          quantity: 2,
          unitPrice: 1899,
          lineTotal: 3798,
        },
      ],
      totalAmount: 3798,
    },
    {
      orderId: 'KL-2026-1044',
      orderDate: '2026-12-21T14:05:00.000Z',
      customerName: 'Priya Joshi',
      customerState: 'Uttarakhand',
      customerGstin: '',
      paymentMethod: 'COD',
      status: 'Pending',
      isDemo: true,
      shippingCost: 99,
      items: [
        {
          id: 'demo-6',
          title: 'Desk Reference Handbook & Setup Guide',
          sku: 'KL-BK-009',
          hsnCode: '4901',
          gstRate: 0,
          quantity: 1,
          unitPrice: 399,
          lineTotal: 399,
        },
        {
          id: 'demo-7',
          title: 'Cotton Microfiber Cleaning Kit',
          sku: 'KL-CL-055',
          hsnCode: '6307',
          gstRate: 5,
          quantity: 2,
          unitPrice: 350,
          lineTotal: 700,
        },
      ],
      totalAmount: 1198,
    },
    {
      orderId: 'KL-2026-1045',
      orderDate: '2026-12-22T18:30:00.000Z',
      customerName: 'Siddharth Verma',
      customerState: 'Delhi',
      customerGstin: '',
      paymentMethod: 'UPI',
      status: 'Cancelled',
      isDemo: true,
      shippingCost: 0,
      items: [
        {
          id: 'demo-8',
          title: 'ANC Wireless Studio Headphones',
          sku: 'KL-HP-901',
          hsnCode: '8518',
          gstRate: 18,
          quantity: 1,
          unitPrice: 8999,
          lineTotal: 8999,
        },
      ],
      totalAmount: 8999,
    },
  ];
}
