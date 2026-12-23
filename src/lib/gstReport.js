import ExcelJS from 'exceljs';

export const GST_RATES = [0, 5, 12, 18, 28];

export function getStoreHomeState() {
  return String(import.meta.env.VITE_STORE_STATE || 'Uttarakhand').trim() || 'Uttarakhand';
}

export function round2(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

/**
 * Protects against Excel/CSV formula injection by prefixing cells that begin
 * with =, +, -, or @ with a leading single quote.
 */
export function sanitizeExcelCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function formatDateDDMMYYYY(isoOrDate) {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function formatDateISO(isoOrDate) {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Groups an order's line items by (hsnCode, gstRate) slab and back-calculates
 * GST-inclusive Taxable Value, CGST, SGST, and IGST.
 * Cancelled orders contribute 0 to GST and taxable totals.
 */
export function computeOrderGstSlabs(order, storeState = getStoreHomeState()) {
  const isCancelled = String(order.status || '').toLowerCase() === 'cancelled';
  const placeOfSupply = String(order.customerState || storeState).trim();
  const isIntraState = placeOfSupply.toLowerCase() === storeState.trim().toLowerCase();

  const items = Array.isArray(order.items) ? order.items : [];
  const slabMap = new Map();

  for (const item of items) {
    const hsnCode = String(item.hsnCode || '8471').trim();
    const gstRate = GST_RATES.includes(Number(item.gstRate)) ? Number(item.gstRate) : 18;
    const key = `${hsnCode}::${gstRate}`;
    const qty = Math.max(1, Number(item.quantity || 1));
    const lineTotal = round2(
      item.lineTotal !== undefined ? item.lineTotal : Number(item.unitPrice || item.price || 0) * qty
    );

    if (!slabMap.has(key)) {
      slabMap.set(key, {
        hsnCode,
        gstRate,
        itemsList: [],
        grossTotal: 0,
      });
    }
    const slab = slabMap.get(key);
    slab.itemsList.push(`${item.title || 'Item'} (x${qty})`);
    slab.grossTotal = round2(slab.grossTotal + lineTotal);
  }

  if (slabMap.size === 0) {
    slabMap.set('8471::18', {
      hsnCode: '8471',
      gstRate: 18,
      itemsList: ['Order Items'],
      grossTotal: round2(order.totalAmount || 0),
    });
  }

  const slabs = [];
  for (const slab of slabMap.values()) {
    if (isCancelled) {
      slabs.push({
        hsnCode: slab.hsnCode,
        gstRate: slab.gstRate,
        itemsSummary: slab.itemsList.join(', '),
        taxableValue: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalGst: 0,
        invoiceTotal: 0,
        grossCancelledAmount: slab.grossTotal,
      });
      continue;
    }

    const taxableValue = round2(slab.grossTotal / (1 + slab.gstRate / 100));
    const totalGst = round2(slab.grossTotal - taxableValue);
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isIntraState) {
      cgst = round2(totalGst / 2);
      sgst = round2(totalGst - cgst);
    } else {
      igst = totalGst;
    }

    slabs.push({
      hsnCode: slab.hsnCode,
      gstRate: slab.gstRate,
      itemsSummary: slab.itemsList.join(', '),
      taxableValue,
      cgst,
      sgst,
      igst,
      totalGst,
      invoiceTotal: slab.grossTotal,
      grossCancelledAmount: 0,
    });
  }

  return slabs;
}

export function summarizeOrdersGst(orders, storeState = getStoreHomeState()) {
  const rateBuckets = Object.fromEntries(
    GST_RATES.map((rate) => [
      rate,
      { rate, taxableValue: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, grossSales: 0 },
    ])
  );

  let grossSales = 0;
  let totalTaxableValue = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;
  let totalGst = 0;
  let activeOrdersCount = 0;
  let cancelledOrdersCount = 0;

  const registerRows = [];

  for (const order of orders) {
    const isCancelled = String(order.status || '').toLowerCase() === 'cancelled';
    if (isCancelled) cancelledOrdersCount += 1;
    else activeOrdersCount += 1;

    const slabs = computeOrderGstSlabs(order, storeState);
    for (const slab of slabs) {
      registerRows.push({
        orderId: order.orderId,
        orderDate: formatDateDDMMYYYY(order.orderDate),
        customerName: order.customerName || 'Walk-in Customer',
        customerState: order.customerState || storeState,
        customerGstin: String(order.customerGstin || '').trim() || 'URP',
        itemsSummary: slab.itemsSummary,
        hsnCode: slab.hsnCode,
        taxableValue: slab.taxableValue,
        gstRate: slab.gstRate,
        cgst: slab.cgst,
        sgst: slab.sgst,
        igst: slab.igst,
        totalGst: slab.totalGst,
        invoiceTotal: slab.invoiceTotal,
        paymentMethod: order.paymentMethod || 'UPI',
        status: order.status || 'Paid',
      });

      if (!isCancelled) {
        const bucket = rateBuckets[slab.gstRate];
        bucket.taxableValue = round2(bucket.taxableValue + slab.taxableValue);
        bucket.cgst = round2(bucket.cgst + slab.cgst);
        bucket.sgst = round2(bucket.sgst + slab.sgst);
        bucket.igst = round2(bucket.igst + slab.igst);
        bucket.totalTax = round2(bucket.totalTax + slab.totalGst);
        bucket.grossSales = round2(bucket.grossSales + slab.invoiceTotal);

        grossSales = round2(grossSales + slab.invoiceTotal);
        totalTaxableValue = round2(totalTaxableValue + slab.taxableValue);
        totalCgst = round2(totalCgst + slab.cgst);
        totalSgst = round2(totalSgst + slab.sgst);
        totalIgst = round2(totalIgst + slab.igst);
        totalGst = round2(totalGst + slab.totalGst);
      }
    }
  }

  return {
    storeState,
    registerRows,
    rateBreakdown: GST_RATES.map((r) => rateBuckets[r]),
    totals: {
      grossSales,
      totalTaxableValue,
      totalCgst,
      totalSgst,
      totalIgst,
      totalGst,
      netPayableTotal: grossSales,
      activeOrdersCount,
      cancelledOrdersCount,
    },
  };
}

export async function exportSalesGstWorkbook({
  orders,
  startDate,
  endDate,
  storeState = getStoreHomeState(),
}) {
  const summary = summarizeOrdersGst(orders, storeState);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Kartline Admin';
  workbook.created = new Date();

  // --- Sheet 1: Sales_Register ---
  const sheet1 = workbook.addWorksheet('Sales_Register');
  sheet1.columns = [
    { header: 'Invoice / Order ID', key: 'orderId', width: 18 },
    { header: 'Order Date', key: 'orderDate', width: 14 },
    { header: 'Customer Name', key: 'customerName', width: 22 },
    { header: 'Customer State / Place of Supply', key: 'customerState', width: 26 },
    { header: 'Customer GSTIN', key: 'customerGstin', width: 18 },
    { header: 'Items Summary', key: 'itemsSummary', width: 38 },
    { header: 'HSN Code', key: 'hsnCode', width: 12 },
    { header: 'Taxable Value (INR)', key: 'taxableValue', width: 19 },
    { header: 'GST Rate (%)', key: 'gstRate', width: 13 },
    { header: 'CGST (INR)', key: 'cgst', width: 14 },
    { header: 'SGST (INR)', key: 'sgst', width: 14 },
    { header: 'IGST (INR)', key: 'igst', width: 14 },
    { header: 'Total GST (INR)', key: 'totalGst', width: 16 },
    { header: 'Invoice Total (INR)', key: 'invoiceTotal', width: 18 },
    { header: 'Payment Method', key: 'paymentMethod', width: 16 },
    { header: 'Order Status', key: 'status', width: 14 },
  ];

  const headerRow1 = sheet1.getRow(1);
  headerRow1.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow1.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF131921' },
  };
  headerRow1.alignment = { vertical: 'middle', horizontal: 'left' };

  for (const row of summary.registerRows) {
    sheet1.addRow({
      orderId: sanitizeExcelCell(row.orderId),
      orderDate: sanitizeExcelCell(row.orderDate),
      customerName: sanitizeExcelCell(row.customerName),
      customerState: sanitizeExcelCell(row.customerState),
      customerGstin: sanitizeExcelCell(row.customerGstin),
      itemsSummary: sanitizeExcelCell(row.itemsSummary),
      hsnCode: sanitizeExcelCell(row.hsnCode),
      taxableValue: row.taxableValue,
      gstRate: row.gstRate,
      cgst: row.cgst,
      sgst: row.sgst,
      igst: row.igst,
      totalGst: row.totalGst,
      invoiceTotal: row.invoiceTotal,
      paymentMethod: sanitizeExcelCell(row.paymentMethod),
      status: sanitizeExcelCell(row.status),
    });
  }

  const currencyCols1 = ['H', 'J', 'K', 'L', 'M', 'N'];
  for (const colLetter of currencyCols1) {
    sheet1.getColumn(colLetter).numFmt = '#,##0.00';
    sheet1.getColumn(colLetter).alignment = { horizontal: 'right' };
  }
  sheet1.getColumn('I').numFmt = '0"%"';
  sheet1.getColumn('I').alignment = { horizontal: 'right' };

  // --- Sheet 2: GST_Summary ---
  const sheet2 = workbook.addWorksheet('GST_Summary');
  sheet2.columns = [
    { width: 22 },
    { width: 22 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ];

  const periodLabel = `${startDate || 'All'} to ${endDate || 'All'}`;
  const generatedAt = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  sheet2.addRow([sanitizeExcelCell('KARTLINE GST SUMMARY REPORT')]);
  sheet2.getRow(1).font = { bold: true, size: 13 };
  sheet2.addRow(['Report Period', sanitizeExcelCell(periodLabel)]);
  sheet2.addRow(['Store Home State', sanitizeExcelCell(summary.storeState)]);
  sheet2.addRow(['Generated Timestamp', sanitizeExcelCell(generatedAt)]);
  sheet2.addRow([
    'Note',
    'Prices are GST-inclusive. Cancelled orders are excluded from GST & sales totals.',
  ]);
  sheet2.addRow([]);

  const tableHeaderRow = sheet2.addRow([
    'GST Rate Slab',
    'Total Taxable Value (INR)',
    'CGST (INR)',
    'SGST (INR)',
    'IGST (INR)',
    'Total Tax (INR)',
  ]);
  tableHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  tableHeaderRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF232F3E' },
  };

  for (const b of summary.rateBreakdown) {
    const r = sheet2.addRow([
      `${b.rate}%`,
      b.taxableValue,
      b.cgst,
      b.sgst,
      b.igst,
      b.totalTax,
    ]);
    for (let col = 2; col <= 6; col += 1) {
      r.getCell(col).numFmt = '#,##0.00';
      r.getCell(col).alignment = { horizontal: 'right' };
    }
  }

  sheet2.addRow([]);
  const grandHeader = sheet2.addRow([
    'Grand Totals',
    'Gross Sales (INR)',
    'Total Taxable Value (INR)',
    'Total CGST (INR)',
    'Total SGST (INR)',
    'Total IGST (INR)',
    'Net Payable / Invoice Total (INR)',
  ]);
  sheet2.getColumn(7).width = 28;
  grandHeader.font = { bold: true };
  grandHeader.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF1F3F6' },
  };

  const grandRow = sheet2.addRow([
    `${summary.totals.activeOrdersCount} Active Orders`,
    summary.totals.grossSales,
    summary.totals.totalTaxableValue,
    summary.totals.totalCgst,
    summary.totals.totalSgst,
    summary.totals.totalIgst,
    summary.totals.netPayableTotal,
  ]);
  grandRow.font = { bold: true };
  for (let col = 2; col <= 7; col += 1) {
    grandRow.getCell(col).numFmt = '#,##0.00';
    grandRow.getCell(col).alignment = { horizontal: 'right' };
  }

  const fromSlug = startDate || formatDateISO(new Date());
  const toSlug = endDate || formatDateISO(new Date());
  const fileName = `sales-gst-report-${fromSlug}_to_${toSlug}.xlsx`;

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return fileName;
}
