import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FileSpreadsheet,
  IndianRupee,
  Package,
  PlusCircle,
  Receipt,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { formatPrice } from '../../lib/catalogQuery.js';
import { formatDateDDMMYYYY, getStoreHomeState, summarizeOrdersGst } from '../../lib/gstReport.js';
import { getSampleDemoOrders, getStoredOrders } from '../../services/adminStorage.js';

export default function AdminDashboardPage() {
  const { products } = useStore();
  const storeState = getStoreHomeState();

  const { orders, isDemoFallback } = useMemo(() => {
    const stored = getStoredOrders();
    if (stored.length > 0) {
      return { orders: stored, isDemoFallback: false };
    }
    return { orders: getSampleDemoOrders(), isDemoFallback: true };
  }, []);

  const gstSummary = useMemo(() => summarizeOrdersGst(orders, storeState), [orders, storeState]);
  const customProductCount = useMemo(
    () => products.filter((p) => p.isAdminAdded).length,
    [products]
  );

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Store overview, catalog inventory, and GST summary ({storeState})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-3.5 py-2 text-xs font-semibold btn-tactile"
          >
            <PlusCircle className="h-4 w-4" />
            Add Product
          </Link>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-3.5 py-2 text-xs font-semibold btn-tactile"
          >
            <FileSpreadsheet className="h-4 w-4" />
            GST Export
          </Link>
        </div>
      </div>

      {isDemoFallback && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>
            <strong>Demo Orders Active:</strong> No customer checkout orders recorded yet. Showing realistic sample Indian orders so you can preview KPIs and GST exports immediately.
          </span>
          <span className="shrink-0 rounded bg-amber-200/70 px-2 py-0.5 font-semibold">DEMO DATA</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Total Revenue (INR)</span>
            <IndianRupee className="h-4 w-4 text-[var(--deal-green)]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-tabular">
            {formatPrice(gstSummary.totals.grossSales)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Excludes {gstSummary.totals.cancelledOrdersCount} cancelled order(s)
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Total Orders</span>
            <ShoppingBag className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-tabular">{orders.length}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {gstSummary.totals.activeOrdersCount} active · {gstSummary.totals.cancelledOrdersCount} cancelled
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Total Products</span>
            <Package className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-tabular">{products.length}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {customProductCount} added via Admin
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Total GST Collected</span>
            <Receipt className="h-4 w-4 text-[var(--deal-green)]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono-tabular">
            ₹{gstSummary.totals.totalGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            CGST+SGST: ₹{(gstSummary.totals.totalCgst + gstSummary.totals.totalSgst).toFixed(2)} · IGST: ₹{gstSummary.totals.totalIgst.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Recent Orders Preview */}
      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <h2 className="text-base font-bold">Recent Orders</h2>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            View all & export
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-alt)] text-[var(--muted)] border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Order ID</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Place of Supply</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {recentOrders.map((order) => (
                <tr key={order.orderId} className="hover:bg-[var(--surface-alt)]/60">
                  <td className="px-4 py-3 font-mono-tabular font-semibold">{order.orderId}</td>
                  <td className="px-4 py-3">{formatDateDDMMYYYY(order.orderDate)}</td>
                  <td className="px-4 py-3 font-medium">{order.customerName}</td>
                  <td className="px-4 py-3">{order.customerState}</td>
                  <td className="px-4 py-3 text-right font-mono-tabular font-semibold">
                    {formatPrice(order.totalAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        order.status === 'Paid'
                          ? 'bg-[var(--deal-bg)] text-[var(--deal-green)]'
                          : order.status === 'Cancelled'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
