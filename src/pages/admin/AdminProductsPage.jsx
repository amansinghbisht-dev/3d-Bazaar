import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  ImageOff,
  PackagePlus,
  Pencil,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { MARKETPLACE_CATEGORIES } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { formatPrice } from '../../lib/catalogQuery.js';
import { GST_RATES } from '../../lib/gstReport.js';

const INITIAL_FORM = {
  title: '',
  brand: '',
  category: 'mobile-accessories',
  customCategory: '',
  price: '',
  discountPercentage: '0',
  stock: '10',
  sku: '',
  hsnCode: '8471',
  gstRate: '18',
  description: '',
  imageUrl: '',
};

const CATEGORY_OPTIONS = MARKETPLACE_CATEGORIES.filter((c) => c.id !== 'all');

function isValidImageUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isWebpagePhotoUrl(url) {
  const trimmed = String(url || '').trim().toLowerCase();
  return (
    trimmed.includes('unsplash.com/photos/') ||
    trimmed.includes('pexels.com/photo/') ||
    trimmed.includes('pixabay.com/photos/')
  );
}

export default function AdminProductsPage() {
  const { products, loading, addAdminProductItem, updateProductItem, deleteProductItem } = useStore();

  const formSectionRef = useRef(null);
  const [editingProductId, setEditingProductId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [imgBroken, setImgBroken] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === 'imageUrl') setImgBroken(false);
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (successMsg) setSuccessMsg('');
  };

  const validate = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Product title is required.';
    if (form.category === '__custom__' && !form.customCategory.trim()) {
      next.customCategory = 'Enter a custom category name.';
    }
    const priceNum = Number(form.price);
    if (!form.price || Number.isNaN(priceNum) || priceNum <= 0) {
      next.price = 'Enter a valid price in INR greater than 0.';
    }
    const discNum = Number(form.discountPercentage || 0);
    if (Number.isNaN(discNum) || discNum < 0 || discNum > 100) {
      next.discountPercentage = 'Discount must be between 0 and 100.';
    }
    const stockNum = Number(form.stock);
    if (
      form.stock === '' ||
      Number.isNaN(stockNum) ||
      !Number.isInteger(stockNum) ||
      stockNum < 0
    ) {
      next.stock = 'Stock must be a whole number (0 or more).';
    }
    if (!form.description.trim()) {
      next.description = 'Product description is required.';
    }
    if (!isValidImageUrl(form.imageUrl)) {
      next.imageUrl = 'Enter a valid http(s):// or / image URL.';
    } else if (isWebpagePhotoUrl(form.imageUrl)) {
      next.imageUrl =
        'This is a webpage URL, not a direct image file. Right-click the photo and choose "Copy image address" (e.g., https://images.unsplash.com/photo-...).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleStartEdit = (product) => {
    const knownCategory = CATEGORY_OPTIONS.some((c) => c.id === product.category);
    setEditingProductId(product.id);
    setForm({
      title: product.title || '',
      brand: product.brand || '',
      category: knownCategory ? product.category : '__custom__',
      customCategory: knownCategory ? '' : product.categoryLabel || product.category || '',
      price: String(product.price || ''),
      discountPercentage: String(product.discountPercentage ?? 0),
      stock: String(product.stock ?? 0),
      sku: product.sku || '',
      hsnCode: product.hsnCode || '8471',
      gstRate: String(product.gstRate ?? 18),
      description: product.description || '',
      imageUrl: product.thumbnail || '',
    });
    setErrors({});
    setImgBroken(false);
    setSuccessMsg('');
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCancelEdit = () => {
    setEditingProductId(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setImgBroken(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const categorySlug =
      form.category === '__custom__'
        ? form.customCategory.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : form.category;

    const payload = {
      title: form.title,
      brand: form.brand,
      category: categorySlug,
      customCategoryLabel: form.category === '__custom__' ? form.customCategory.trim() : '',
      price: Number(form.price),
      discountPercentage: Number(form.discountPercentage || 0),
      stock: Number(form.stock),
      sku: form.sku,
      hsnCode: form.hsnCode,
      gstRate: Number(form.gstRate),
      description: form.description,
      imageUrl: form.imageUrl.trim(),
    };

    if (editingProductId) {
      const updated = updateProductItem(editingProductId, payload);
      setEditingProductId(null);
      setForm(INITIAL_FORM);
      setImgBroken(false);
      setSuccessMsg(`"${updated.title}" (${updated.sku}) updated and synced to the storefront.`);
    } else {
      const created = addAdminProductItem(payload);
      setForm(INITIAL_FORM);
      setImgBroken(false);
      setSuccessMsg(`"${created.title}" (${created.sku}) added and live on the storefront.`);
    }
  };

  const availableCategories = useMemo(() => {
    const map = new Map();
    for (const c of CATEGORY_OPTIONS) map.set(c.id, c.label);
    for (const p of products) {
      if (p.category && !map.has(p.category)) {
        map.set(p.category, p.categoryLabel || p.category);
      }
    }
    return [...map.entries()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.sku} ${p.brand} ${p.categoryLabel}`.toLowerCase().includes(q);
    });
  }, [products, searchQuery, categoryFilter]);

  const previewUrl = isValidImageUrl(form.imageUrl) ? form.imageUrl.trim() : '';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Product Management</h1>
        <p className="text-sm text-[var(--muted)] mt-0.5">
          Add new products to the live storefront catalog and manage existing inventory.
        </p>
      </div>

      {/* Add / Edit Product Form */}
      <section
        ref={formSectionRef}
        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2">
            {editingProductId ? (
              <Pencil className="h-5 w-5 text-[var(--accent)]" />
            ) : (
              <PackagePlus className="h-5 w-5 text-[var(--accent)]" />
            )}
            <h2 className="text-base font-bold">
              {editingProductId ? 'Edit Product' : 'Add New Product'}
            </h2>
          </div>
          {editingProductId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-alt)]"
            >
              <X className="h-3.5 w-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        {successMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-green-200 bg-[var(--deal-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--deal-green)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prod-title" className="block text-xs font-semibold mb-1">
                Product Title <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g., Keychron K2 Pro Mechanical Keyboard"
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
            </div>

            <div>
              <label htmlFor="prod-category" className="block text-xs font-semibold mb-1">
                Category <span className="text-red-600">*</span>
              </label>
              <select
                id="prod-category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
                <option value="__custom__">+ Custom Category</option>
              </select>
            </div>

            {form.category === '__custom__' ? (
              <div>
                <label htmlFor="prod-custom-cat" className="block text-xs font-semibold mb-1">
                  Custom Category Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="prod-custom-cat"
                  type="text"
                  value={form.customCategory}
                  onChange={(e) => updateField('customCategory', e.target.value)}
                  placeholder="e.g., Desk Lighting"
                  className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
                {errors.customCategory && (
                  <p className="mt-1 text-xs text-red-600">{errors.customCategory}</p>
                )}
              </div>
            ) : (
              <div>
                <label htmlFor="prod-brand" className="block text-xs font-semibold mb-1">
                  Brand (optional)
                </label>
                <input
                  id="prod-brand"
                  type="text"
                  value={form.brand}
                  onChange={(e) => updateField('brand', e.target.value)}
                  placeholder="Kartline Select"
                  className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="prod-price" className="block text-xs font-semibold mb-1">
                Price (INR, GST-inclusive) <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-price"
                type="number"
                min="1"
                step="1"
                value={form.price}
                onChange={(e) => updateField('price', e.target.value)}
                placeholder="2499"
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm font-mono-tabular focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.price && <p className="mt-1 text-xs text-red-600">{errors.price}</p>}
            </div>

            <div>
              <label htmlFor="prod-discount" className="block text-xs font-semibold mb-1">
                Discount % (0–100)
              </label>
              <input
                id="prod-discount"
                type="number"
                min="0"
                max="100"
                value={form.discountPercentage}
                onChange={(e) => updateField('discountPercentage', e.target.value)}
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm font-mono-tabular focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.discountPercentage && (
                <p className="mt-1 text-xs text-red-600">{errors.discountPercentage}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-stock" className="block text-xs font-semibold mb-1">
                Stock Quantity <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(e) => updateField('stock', e.target.value)}
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm font-mono-tabular focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.stock && <p className="mt-1 text-xs text-red-600">{errors.stock}</p>}
            </div>

            <div>
              <label htmlFor="prod-sku" className="block text-xs font-semibold mb-1">
                SKU / Product Code (auto if blank)
              </label>
              <input
                id="prod-sku"
                type="text"
                value={form.sku}
                onChange={(e) => updateField('sku', e.target.value)}
                placeholder="KL-ADM-101"
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm font-mono-tabular focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prod-hsn" className="block text-xs font-semibold mb-1">
                HSN Code
              </label>
              <input
                id="prod-hsn"
                type="text"
                value={form.hsnCode}
                onChange={(e) => updateField('hsnCode', e.target.value)}
                placeholder="8471"
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm font-mono-tabular focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prod-gst" className="block text-xs font-semibold mb-1">
                GST Rate (%)
              </label>
              <select
                id="prod-gst"
                value={form.gstRate}
                onChange={(e) => updateField('gstRate', e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm font-mono-tabular focus:border-[var(--accent)] focus:outline-none"
              >
                {GST_RATES.map((rate) => (
                  <option key={rate} value={String(rate)}>
                    {rate}% GST
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="prod-image" className="block text-xs font-semibold mb-1">
                Image URL <span className="text-red-600">*</span>
              </label>
              <input
                id="prod-image"
                type="url"
                value={form.imageUrl}
                onChange={(e) => updateField('imageUrl', e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.imageUrl && <p className="mt-1 text-xs text-red-600">{errors.imageUrl}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="prod-desc" className="block text-xs font-semibold mb-1">
                Description <span className="text-red-600">*</span>
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Key specifications, materials, and warranty details..."
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-red-600">{errors.description}</p>
              )}
            </div>
          </div>

          {/* Live Image Preview + Submit */}
          <div className="flex flex-col justify-between gap-4 rounded-md border border-[var(--border)] bg-[var(--surface-alt)] p-4">
            <div>
              <p className="text-xs font-semibold mb-2">Live Image Preview</p>
              <div className="aspect-square w-full overflow-hidden rounded-md border border-[var(--border)] bg-white flex items-center justify-center">
                {previewUrl && !imgBroken && !isWebpagePhotoUrl(previewUrl) ? (
                  <img
                    src={previewUrl}
                    alt="Product preview"
                    onError={() => setImgBroken(true)}
                    className="h-full w-full object-contain p-3"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-[var(--muted)] px-4 text-center">
                    <ImageOff className="h-8 w-8 opacity-50" />
                    <span className="text-xs">
                      {isWebpagePhotoUrl(previewUrl)
                        ? 'Webpage link detected. Use "Copy image address" for the direct image URL.'
                        : imgBroken
                          ? 'Image failed to load. Check URL.'
                          : 'Paste a valid direct image URL to preview'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] font-semibold text-sm py-2.5 px-4 btn-tactile"
            >
              {editingProductId ? (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              ) : (
                <>
                  <PackagePlus className="h-4 w-4" />
                  Add Product to Catalog
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Existing Product List */}
      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border)]">
          <div>
            <h2 className="text-base font-bold">Catalog Inventory ({filteredProducts.length})</h2>
            <p className="text-xs text-[var(--muted)]">
              Includes admin-added items and synced marketplace catalog
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, SKU..."
                className="rounded-md border border-[var(--border)] pl-8 pr-3 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-md border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {availableCategories.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-alt)] text-[var(--muted)] border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">HSN / GST</th>
                <th className="px-4 py-3 font-semibold text-right">Price</th>
                <th className="px-4 py-3 font-semibold text-right">Stock</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading && products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                    Loading catalog...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--muted)]">
                    No matching products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--surface-alt)]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <img
                          src={p.thumbnail}
                          alt={p.title}
                          className="h-10 w-10 rounded border border-[var(--border)] bg-white object-contain p-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold truncate max-w-[240px]" title={p.title}>
                            {p.title}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-[var(--muted)]">{p.brand}</span>
                            {p.isAdminAdded && (
                              <span className="rounded bg-[var(--deal-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--deal-green)]">
                                Admin Added
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular">{p.sku}</td>
                    <td className="px-4 py-3">{p.categoryLabel}</td>
                    <td className="px-4 py-3 font-mono-tabular">
                      {p.hsnCode || '8471'} · {p.gstRate ?? 18}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-semibold">
                      {formatPrice(p.price)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular">{p.stock}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Link
                          to={`/product/${p.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          title="View on storefront"
                          className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-[11px] hover:bg-[var(--surface-alt)]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleStartEdit(p)}
                          aria-label={`Edit ${p.title}`}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--surface-alt)]"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>

                        {confirmDeleteId === p.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteProductItem(p.id, p.title);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[var(--border)] px-2 py-1 text-[11px] hover:bg-[var(--surface-alt)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            aria-label={`Delete ${p.title}`}
                            className="inline-flex items-center gap-1 rounded border border-red-200 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
