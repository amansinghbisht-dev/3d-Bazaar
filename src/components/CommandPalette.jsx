import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { formatPrice, queryCatalog } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';

export default function CommandPalette() {
  const { products, commandPaletteOpen, setCommandPaletteOpen } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!commandPaletteOpen) return;
    setQuery('');
    inputRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const matches = useMemo(
    () => queryCatalog(products, { query }).slice(0, 8),
    [products, query]
  );

  if (!commandPaletteOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setCommandPaletteOpen(false);
    navigate(`/catalog${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={() => setCommandPaletteOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Quick catalog command search"
      data-command-palette-dialog="true"
    >
      <div
        className="w-full max-w-xl rounded-md border border-[var(--border)] bg-white text-[var(--text)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center border-b border-[var(--border)] px-3">
          <Search className="h-4 w-4 text-[var(--muted)] shrink-0 ml-1" />
          <label htmlFor="cmd-search-input" className="sr-only">
            Quick product search
          </label>
          <input
            id="cmd-search-input"
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to product or press Enter to filter catalog…"
            className="flex-1 px-3 py-3.5 text-sm outline-none bg-transparent min-h-[48px]"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Close command search"
            className="inline-flex h-11 w-11 items-center justify-center rounded text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </form>

        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)]">
          {matches.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCommandPaletteOpen(false);
                navigate(`/product/${item.slug}`);
              }}
              className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[var(--bg)] min-h-[52px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={item.thumbnail}
                  alt=""
                  className="h-10 w-10 rounded border border-[var(--border)] bg-[var(--surface-alt)] object-contain p-1 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{item.title}</div>
                  <div className="text-xs text-[var(--muted)] truncate">
                    {item.brand} · {item.categoryLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-bold tabular-nums">{formatPrice(item.price)}</span>
                <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
              </div>
            </button>
          ))}
          {matches.length === 0 && (
            <div className="p-6 text-center text-sm text-[var(--muted)]">
              No matching products found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
