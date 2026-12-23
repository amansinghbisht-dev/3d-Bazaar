import { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Filter, RotateCcw } from 'lucide-react';
import {
  exportSalesGstWorkbook,
  formatDateDDMMYYYY,
  formatDateISO,
  getStoreHomeState,
  summarizeOrdersGst,
} from '../../lib/gstReport.js';
import { getSampleDemoOrders, getStoredOrders } from '../../services/adminStorage.js';

const STATUS_OPTIONS = ['All', 'Paid', 'Pending', 'Cancelled'];

export default function AdminReportsPage() {
  const storeState = getStoreHomeState();

  const [storedOrders, setStoredOrders] = useState(() => getStoredOrders());
  const [includeDemoWhenRealExist, setIncludeDemoWhenRealExist] = useState(false);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState('');

  useEffect(() => {
    const sync = () => setStoredOrders(getStoredOrders());
    window.addEventListener('kartline-orders-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('kartline-orders-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const hasRealOrders = storedOrders.length > 0;
  const showingDemoFallback = !hasRealOrders;

  const baseOrders = useMemo(() => {
    if (showingDemoFallback) return getSampleDemoOrders();
    if (includeDemoWhenRealExist) return [...storedOrders, ...getSampleDemoOrders()];
    return storedOrders;
  }, [showingDemoFallback, includeDemoWhenRealExist, storedOrders]);

  const filteredOrders = useMemo(() => {
    return baseOrders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      const orderIso = formatDateISO(order.orderDate);
      if (startDate && orderIso < startDate) return false;
      if (endDate && orderIso > endDate) return false;
      return true;
    });
  }, [baseOrders, statusFilter, startDate, endDate]);

  const gstSummary = useMemo(
    () => summarizeOrdersGst(filteredOrders, storeState),
    [filteredOrders, storeState]
  );

  const handleExport = async () => {
    if (filteredOrders.length === 0) return;
    setExporting(true);
    setExportNotice('');
    try {
      const dates = filteredOrders.map((o) => formatDateISO(o.orderDate)).filter(Boolean).sort();
      const effectiveStart = startDate || dates[0] || formatDateISO(new Date());
      const effectiveEnd = endDate || dates[dates.length - 1] || formatDateISO(new Date());

      const fileName = await exportSalesGstWorkbook({
        orders: filteredOrders,
        startDate: effectiveStart,
        endDate: effectiveEnd,
        storeState,
      });
      setExportNotice(`Exported ${fileName} (Sales_Register + GST_Summary).`);
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
    setStatusFilter('All');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sales & Indian GST Reports</h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Store Home State: <strong>{storeState}</strong> · Intra-state splits CGST+SGST; Inter-state uses IGST.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting || filteredOrders.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-4 py-2.5 text-xs font-bold shadow-sm btn-tactile disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Generating .xlsx...' : 'Export to Excel (.xlsx)'}
        </button>
      </div>

      {showingDemoFallback ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>
            <strong>Demo Data Mode:</strong> No real customer orders have been placed yet. Sample orders are loaded so you can test filtering and GST Excel exports immediately.
          </span>
          <span className="shrink-0 rounded bg-amber-200/70 px-2 py-0.5 font-semibold">DEMO DATA</span>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          <span>
            Showing <strong>{storedOrders.length}</strong> recorded customer order(s).
          </span>
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={includeDemoWhenRealExist}
              onChange={(e) => setIncludeDemoWhenRealExist(e.target.checked)}
              className="rounded border-[var(--border)]"
            />
            Include sample demo orders
          </label>
        </div>
      )}

      {exportNotice && (
        <div className="rounded-md border border-green-200 bg-[var(--deal-bg)] px-4 py-2.5 text-xs font-medium text-[var(--deal-green)] flex items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Filters */}
      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] pb-2">
            <Filter className="h-3.5 w-3.5" />
            Filters:
          </div>

          <div>
            <label htmlFor="report-start" className="block text-[11px] font-semibold mb-1">
              Start Date
            </label>
            <input
              id="report-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="report-end" className="block text-[11px] font-semibold mb-1">
              End Date
            </label>
            <input
              id="report-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="report-status" className="block text-[11px] font-semibold mb-1">
              Order Status
            </label>
            <select
              id="report-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-[var(--border)] bg-white px-3 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-alt)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </section>

      {/* GST Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Taxable Value', value: gstSummary.totals.totalTaxableValue },
          { label: 'CGST', value: gstSummary.totals.totalCgst },
          { label: 'SGST', value: gstSummary.totals.totalSgst },
          { label: 'IGST', value: gstSummary.totals.totalIgst },
          { label: 'Total GST', value: gstSummary.totals.totalGst },
          { label: 'Net Invoice Total', value: gstSummary.totals.netPayableTotal },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5"
          >
            <p className="text-[11px] font-medium text-[var(--muted)]">{metric.label}</p>
            <p className="mt-1 text-base font-bold font-mono-tabular">
              ₹{metric.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        ))}
      </div>

      {/* Sales Register Preview Table */}
      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="text-sm font-bold">
            Sales Register Preview ({gstSummary.registerRows.length} HSN/rate rows across {filteredOrders.length} orders)
          </h2>
          <span className="text-[11px] text-[var(--muted)]">
            Cancelled orders excluded from GST totals
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-alt)] text-[var(--muted)] border-b border-[var(--border)]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Order ID</th>
                <th className="px-3 py-2.5 font-semibold">Date</th>
                <th className="px-3 py-2.5 font-semibold">Customer</th>
                <th className="px-3 py-2.5 font-semibold">Place of Supply</th>
                <th className="px-3 py-2.5 font-semibold">GSTIN</th>
                <th className="px-3 py-2.5 font-semibold">Items & HSN</th>
                <th className="px-3 py-2.5 font-semibold text-right">Taxable</th>
                <th className="px-3 py-2.5 font-semibold text-right">Rate</th>
                <th className="px-3 py-2.5 font-semibold text-right">CGST</th>
                <th className="px-3 py-2.5 font-semibold text-right">SGST</th>
                <th className="px-3 py-2.5 font-semibold text-right">IGST</th>
                <th className="px-3 py-2.5 font-semibold text-right">Invoice Total</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {gstSummary.registerRows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-[var(--muted)]">
                    No orders match the selected filters.
                  </td>
                </tr>
              ) : (
                gstSummary.registerRows.map((row, idx) => (
                  <tr key={`${row.orderId}-${row.hsnCode}-${row.gstRate}-${idx}`} className="hover:bg-[var(--surface-alt)]/60">
                    <td className="px-3 py-2.5 font-mono-tabular font-semibold whitespace-nowrap">
                      {row.orderId}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{row.orderDate}</td>
                    <td className="px-3 py-2.5 font-medium whitespace-nowrap">{row.customerName}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{row.customerState}</td>
                    <td className="px-3 py-2.5 font-mono-tabular">{row.customerGstin}</td>
                    <td className="px-3 py-2.5 max-w-[240px]">
                      <div className="truncate" title={row.itemsSummary}>
                        {row.itemsSummary}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] font-mono-tabular">
                        HSN: {row.hsnCode}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular">
                      {row.taxableValue.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular">{row.gstRate}%</td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular">
                      {row.cgst.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular">
                      {row.sgst.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular">
                      {row.igst.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular font-semibold">
                      {row.invoiceTotal.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          row.status === 'Paid'
                            ? 'bg-[var(--deal-bg)] text-[var(--deal-green)]'
                            : row.status === 'Cancelled'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {row.status}
                      </span>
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
