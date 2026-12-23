import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import HomePage from './pages/HomePage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProtectedAdminRoute from './components/admin/ProtectedAdminRoute.jsx';
import AdminLayout from './components/admin/AdminLayout.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminProductsPage from './pages/admin/AdminProductsPage.jsx';
import AdminReportsPage from './pages/admin/AdminReportsPage.jsx';

function ScrollToTopOnPathChange() {
  const { pathname } = useLocation();
  const { setCartDrawerOpen, setCommandPaletteOpen } = useStore();

  useEffect(() => {
    window.scrollTo(0, 0);
    setCartDrawerOpen(false);
    setCommandPaletteOpen(false);
  }, [pathname, setCartDrawerOpen, setCommandPaletteOpen]);

  return null;
}

function StoreShell() {
  const { toastMsg, setToastMsg } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <ScrollToTopOnPathChange />
      <Header />

      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      <Footer />
      <CartDrawer />
      <CommandPalette />

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-md bg-[#131921] text-white px-4 py-2 text-xs font-medium shadow-lg"
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            aria-label="Dismiss notification"
            className="text-white/80 hover:text-white min-h-[44px] min-w-[44px] inline-flex items-center justify-center -mr-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
        </Route>
        <Route path="*" element={<StoreShell />} />
      </Routes>
    </StoreProvider>
  );
}
