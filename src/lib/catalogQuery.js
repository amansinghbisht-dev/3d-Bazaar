export const PRICE_RANGES = [
  { id: 'all', label: 'All Prices', min: 0, max: Infinity },
  { id: 'under-2500', label: 'Under ₹2,500', min: 0, max: 2500 },
  { id: '2500-15000', label: '₹2,500 – ₹15,000', min: 2500, max: 15000 },
  { id: '15000-50000', label: '₹15,000 – ₹50,000', min: 15000, max: 50000 },
  { id: '50000-plus', label: '₹50,000 & Above', min: 50000, max: Infinity },
];

export const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'discount-desc', label: 'Highest Discount' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'rating-desc', label: 'Top Rated' },
];

export function formatPrice(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(Number(value || 0)));
}

export function queryCatalog(products, filters) {
  const {
    category = 'all',
    brands = [],
    priceRangeId = 'all',
    minRating = 0,
    inStockOnly = false,
    query = '',
    sort = 'featured',
  } = filters;

  const activeRange = PRICE_RANGES.find((r) => r.id === priceRangeId) || PRICE_RANGES[0];
  const tokens = String(query || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const matched = products.filter((p) => {
    if (category !== 'all' && p.category !== category) return false;
    if (brands.length > 0 && !brands.includes(p.brand)) return false;
    if (p.price < activeRange.min || p.price > activeRange.max) return false;
    if (p.rating < minRating) return false;
    if (inStockOnly && p.stock <= 0) return false;

    if (tokens.length > 0) {
      const haystack = `${p.title} ${p.brand} ${p.categoryLabel} ${p.description} ${p.tags.join(' ')}`.toLowerCase();
      if (!tokens.every((tok) => haystack.includes(tok))) return false;
    }
    return true;
  });

  const sorted = [...matched];
  if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
  else if (sort === 'discount-desc') sorted.sort((a, b) => b.discountPercentage - a.discountPercentage);
  else if (sort === 'rating-desc') sorted.sort((a, b) => b.rating - a.rating);
  return sorted;
}

export function computeFacetCounts(products, activeCategory = 'all') {
  const categoryCounts = { all: products.length };
  for (const p of products) {
    categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
  }

  const brandPool =
    activeCategory === 'all'
      ? products
      : products.filter((p) => p.category === activeCategory);
  const brandMap = new Map();
  for (const p of brandPool) {
    brandMap.set(p.brand, (brandMap.get(p.brand) || 0) + 1);
  }
  const brands = [...brandMap.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 16);

  return { categoryCounts, brands };
}
