const DUMMYJSON_BASE = 'https://dummyjson.com/products/category';
const USD_TO_INR_RATE = 84;

export const MARKETPLACE_CATEGORIES = [
  { id: 'all', label: 'All Departments', shortLabel: 'All' },
  { id: 'smartphones', label: 'Smartphones', shortLabel: 'Smartphones' },
  { id: 'laptops', label: 'Laptops', shortLabel: 'Laptops' },
  { id: 'mobile-accessories', label: 'Mobile Accessories', shortLabel: 'Accessories' },
  { id: 'tablets', label: 'Tablets', shortLabel: 'Tablets' },
  { id: 'mens-watches', label: 'Watches', shortLabel: 'Watches' },
  { id: 'sunglasses', label: 'Sunglasses', shortLabel: 'Sunglasses' },
  { id: 'home-decoration', label: 'Home Decor', shortLabel: 'Home Decor' },
  { id: 'sports-accessories', label: 'Sports Gear', shortLabel: 'Sports' },
];

const CATEGORY_LABELS = Object.fromEntries(
  MARKETPLACE_CATEGORIES.map((c) => [c.id, c.label])
);

function toInrPrice(usdAmount) {
  const raw = Number(usdAmount || 0) * USD_TO_INR_RATE;
  if (raw <= 0) return 0;
  return Math.max(99, Math.round(raw));
}

export function slugifyProduct(text, id) {
  const base = String(text || 'product')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base}-${id}`;
}

export function extractIdFromSlug(slug) {
  const match = String(slug || '').match(/-(\d+)$/);
  return match ? Number(match[1]) : null;
}

export function normalizeProduct(raw) {
  const price = toInrPrice(raw.price);
  const discountPercentage = Math.round(Number(raw.discountPercentage || 0));
  const mrp =
    discountPercentage > 0 && discountPercentage < 95
      ? Math.round(price / (1 - discountPercentage / 100))
      : price;

  const images =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images
      : raw.thumbnail
        ? [raw.thumbnail]
        : [];

  const reviews = Array.isArray(raw.reviews) ? raw.reviews : [];

  return {
    id: raw.id,
    slug: slugifyProduct(raw.title, raw.id),
    sku: raw.sku || `KL-${String(raw.id).padStart(4, '0')}`,
    title: raw.title,
    brand: raw.brand || 'Kartline Select',
    category: raw.category,
    categoryLabel: CATEGORY_LABELS[raw.category] || raw.category,
    description: raw.description || '',
    price,
    mrp,
    savings: Math.max(0, mrp - price),
    discountPercentage,
    rating: Number(raw.rating || 0),
    reviewCount: reviews.length,
    reviews,
    stock: Number(raw.stock ?? 0),
    availabilityStatus: raw.availabilityStatus || (Number(raw.stock ?? 0) > 0 ? 'In Stock' : 'Out of Stock'),
    weight: raw.weight ? `${Math.round(raw.weight * 28.35)} g` : 'Standard',
    dimensions: raw.dimensions
      ? `${raw.dimensions.width} × ${raw.dimensions.height} × ${raw.dimensions.depth} cm`
      : 'Standard Fit',
    shippingInformation: 'Free Delivery above ₹499 · Pan-India Dispatch',
    warrantyInformation: raw.warrantyInformation || '1 Year Brand Warranty in India',
    returnPolicy: '10-day easy replacement & return',
    minimumOrderQuantity: Number(raw.minimumOrderQuantity || 1),
    thumbnail: raw.thumbnail || images[0] || '',
    images,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
  };
}

export async function fetchMarketplaceCatalog(signal) {
  const categoryIds = MARKETPLACE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id);
  const results = await Promise.all(
    categoryIds.map(async (cat) => {
      const res = await fetch(`${DUMMYJSON_BASE}/${cat}`, { signal });
      if (!res.ok) {
        throw new Error(`Failed to fetch ${cat} (${res.status})`);
      }
      const json = await res.json();
      return Array.isArray(json.products) ? json.products : [];
    })
  );

  return results.flat().map(normalizeProduct);
}

export async function fetchProductById(id, signal) {
  const res = await fetch(`https://dummyjson.com/products/${id}`, { signal });
  if (!res.ok) {
    throw new Error(`Product not found (${res.status})`);
  }
  const raw = await res.json();
  return normalizeProduct(raw);
}
