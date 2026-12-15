import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 text-center space-y-5">
      <p className="font-mono-tabular text-xs font-bold uppercase tracking-widest text-[#9A3412]">
        404 · Page Not Found
      </p>
      <h1 className="text-3xl font-bold">We could not find that storefront page.</h1>
      <p className="text-sm text-[var(--muted)]">
        The link may have moved or the product slug is no longer active. Return home or search all 8 departments.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          to="/"
          className="btn-tactile inline-flex items-center gap-2 rounded bg-[#131921] text-white px-5 min-h-[44px] text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Link
          to="/catalog"
          className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] text-[var(--accent-ink)] px-5 min-h-[44px] text-sm font-bold"
        >
          <Search className="h-4 w-4" />
          Browse Catalog
        </Link>
      </div>
    </main>
  );
}
