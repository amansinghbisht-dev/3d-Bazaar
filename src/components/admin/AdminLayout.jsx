import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { getAdminSession, logoutAdmin } from '../../services/adminAuth.js';
import { getStoreHomeState } from '../../lib/gstReport.js';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package, end: false },
  { to: '/admin/reports', label: 'Reports & GST Export', icon: FileSpreadsheet, end: false },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const session = getAdminSession();
  const storeState = getStoreHomeState();

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg)] text-[var(--text)]">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between bg-[var(--nav-bg)] text-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle admin navigation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-white/10"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link to="/admin" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">
              K
            </span>
            <span>KARTLINE Admin</span>
          </Link>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden bg-[var(--nav-sub)] text-white px-4 py-3 space-y-1 border-b border-white/10">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
          <Link
            to="/"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Store className="h-4 w-4" />
            View Storefront
          </Link>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col bg-[var(--nav-bg)] text-white">
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-white/10">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">
            K
          </span>
          <div>
            <div className="text-base font-bold tracking-tight">
              KARTLINE<span className="text-[var(--accent)]">.in</span>
            </div>
            <div className="text-[11px] text-white/60 flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-[var(--accent)]" />
              Admin Console
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="rounded-md bg-[var(--nav-sub)] px-3 py-2.5 text-xs">
            <p className="text-white/60">Signed in as</p>
            <p className="font-medium text-white truncate">{session?.email || 'admin@kartline.in'}</p>
            <p className="text-[11px] text-white/60 mt-1">Home State: {storeState}</p>
          </div>

          <Link
            to="/"
            className="flex w-full items-center justify-center gap-2 rounded-md border border-white/20 px-3 py-2 text-xs font-medium text-white/90 hover:bg-white/10 transition-colors"
          >
            <Store className="h-3.5 w-3.5" />
            View Storefront
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600/80 transition-colors btn-tactile"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
