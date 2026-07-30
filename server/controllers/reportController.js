/**
 * Report Controller
 * Generates business reports including:
 * - Sales reports (daily/weekly/monthly aggregation)
 * - GST reports by rate
 * - Profit & Loss reports
 * - Expense reports by category
 * - PDF and Excel export
 */
const Sale = require('../models/Sale');
const Expense = require('../models/Expense');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

/**
 * Parse date range from query params.
 * Defaults to current month if not specified.
 */
const parseDateRange = (query) => {
  const now = new Date();
  let startDate, endDate;

  if (query.startDate) {
    startDate = new Date(query.startDate);
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  if (query.endDate) {
    endDate = new Date(query.endDate);
    endDate.setDate(endDate.getDate() + 1); // Include the end date
  } else {
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  }

  return { startDate, endDate };
};

/**
 * @desc    Get sales report aggregated by date range
 * @route   GET /api/reports/sales
 * @access  Private (super_admin, business_owner, store_manager, accountant)
 */
const getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req.query);

    // Determine grouping interval: daily, weekly, or monthly
    const groupBy = req.query.groupBy || 'daily';

    let dateGroupExpression;
    switch (groupBy) {
      case 'weekly':
        dateGroupExpression = { $isoWeek: '$createdAt' };
        break;
      case 'monthly':
        dateGroupExpression = {
          $dateToString: { format: '%Y-%m', date: '$createdAt' },
        };
        break;
      default: // daily
        dateGroupExpression = {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
        };
    }

    // Main aggregation: totals per period
    const salesData = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lt: endDate },
          status: 'completed',
        },
      },
      {
        $group: {
          _id: dateGroupExpression,
          totalSales: { $sum: 1 },
          totalRevenue: { $sum: '$grandTotal' },
          totalGst: { $sum: '$totalGst' },
          totalDiscount: { $sum: '$totalDiscount' },
          avgOrderValue: { $avg: '$grandTotal' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Item count aggregation
    const itemStats = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lt: endDate },
          status: 'completed',
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          totalItemsSold: { $sum: '$items.quantity' },
          uniqueProducts: { $addToSet: '$items.product' },
        },
      },
      {
        $project: {
          totalItemsSold: 1,
          uniqueProductCount: { $size: '$uniqueProducts' },
        },
      },
    ]);

    // Payment method breakdown
    const paymentBreakdown = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lt: endDate },
          status: 'completed',
        },
      },
      { $unwind: '$payments' },
      {
        $group: {
          _id: '$payments.method',
          total: { $sum: '$payments.amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Overall summary
    const overallSummary = {
      totalSales: salesData.reduce((sum, d) => sum + d.totalSales, 0),
      totalRevenue: salesData.reduce((sum, d) => sum + d.totalRevenue, 0),
      totalGst: salesData.reduce((sum, d) => sum + d.totalGst, 0),
      totalDiscount: salesData.reduce((sum, d) => sum + d.totalDiscount, 0),
      totalItemsSold: itemStats[0]?.totalItemsSold || 0,
      uniqueProductCount: itemStats[0]?.uniqueProductCount || 0,
    };

    res.status(200).json({
      success: true,
      data: {
        period: {
          startDate: startDate.toISOString().split('T')[0],
          endDate: new Date(endDate.getTime() - 86400000).toISOString().split('T')[0],
          groupBy,
        },
        summary: overallSummary,
        salesData,
        paymentBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get GST report: GST collected by rate for a date range
 * @route   GET /api/reports/gst
 * @access  Private (super_admin, business_owner, accountant)
 */
const getGstReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req.query);

    const gstBreakdown = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lt: endDate },
          status: 'completed',
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.gstRate',
          taxableAmount: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          gstCollected: { $sum: '$items.gstAmount' },
          itemCount: { $sum: '$items.quantity' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const totalGst = gstBreakdown.reduce((sum, g) => sum + g.gstCollected, 0);
    const totalTaxable = gstBreakdown.reduce((sum, g) => sum + g.taxableAmount, 0);

    res.status(200).json({
      success: true,
      data: {
        period: {
          startDate: startDate.toISOString().split('T')[0],
          endDate: new Date(endDate.getTime() - 86400000).toISOString().split('T')[0],
        },
        totalTaxableAmount: totalTaxable,
        totalGstCollected: totalGst,
        breakdown: gstBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get profit report: Revenue - Cost - Expenses
 * @route   GET /api/reports/profit
 * @access  Private (super_admin, business_owner, accountant)
 */
const getProfitReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req.query);

    // Calculate revenue and cost from sales
    const [salesSummary] = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lt: endDate },
          status: 'completed',
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: '$items.total',
          },
          totalCost: {
            $sum: { $multiply: ['$items.costPrice', '$items.quantity'] },
          },
          totalGst: {
            $sum: '$items.gstAmount',
          },
        },
      },
    ]);

    // Calculate total expenses for the period
    const [expenseSummary] = await Expense.aggregate([
      {
        $match: {
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: null,
          totalExpenses: { $sum: '$amount' },
        },
      },
    ]);

    const revenue = salesSummary?.totalRevenue || 0;
    const cost = salesSummary?.totalCost || 0;
    const gst = salesSummary?.totalGst || 0;
    const expenses = expenseSummary?.totalExpenses || 0;
    const grossProfit = revenue - cost;
    const netProfit = grossProfit - expenses;
    const profitMargin = revenue > 0 ? ((netProfit / revenue) * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      data: {
        period: {
          startDate: startDate.toISOString().split('T')[0],
          endDate: new Date(endDate.getTime() - 86400000).toISOString().split('T')[0],
        },
        revenue,
        costOfGoods: cost,
        grossProfit,
        gstCollected: gst,
        totalExpenses: expenses,
        netProfit,
        profitMargin: parseFloat(profitMargin),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get expense report: breakdown by category for a date range
 * @route   GET /api/reports/expenses
 * @access  Private (super_admin, business_owner, accountant)
 */
const getExpenseReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req.query);

    const categoryBreakdown = await Expense.aggregate([
      {
        $match: {
          date: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const grandTotal = categoryBreakdown.reduce((sum, c) => sum + c.total, 0);

    res.status(200).json({
      success: true,
      data: {
        period: {
          startDate: startDate.toISOString().split('T')[0],
          endDate: new Date(endDate.getTime() - 86400000).toISOString().split('T')[0],
        },
        grandTotal,
        breakdown: categoryBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export sales report as PDF
 * @route   GET /api/reports/export/pdf
 * @access  Private
 */
const exportPDF = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req.query);

    // Fetch sales data
    const sales = await Sale.find({
      createdAt: { $gte: startDate, $lt: endDate },
      status: 'completed',
    })
      .populate('customer', 'name')
      .populate('cashier', 'name')
      .sort({ createdAt: -1 })
      .lean();

    // Calculate totals
    const totalRevenue = sales.reduce((sum, s) => sum + s.grandTotal, 0);
    const totalGst = sales.reduce((sum, s) => sum + s.totalGst, 0);
    const totalDiscount = sales.reduce((sum, s) => sum + s.totalDiscount, 0);

    // Create PDF
    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=sales-report-${startDate.toISOString().split('T')[0]}.pdf`
    );

    // Pipe the PDF directly to the response
    doc.pipe(res);

    // --- PDF Content ---

    // Header
    doc
      .fontSize(22)
      .font('Helvetica-Bold')
      .text('Smart Cloud POS', { align: 'center' });
    doc.fontSize(14).text('Sales Report', { align: 'center' });
    doc.moveDown(0.5);
    doc
      .fontSize(10)
      .font('Helvetica')
      .text(
        `Period: ${startDate.toISOString().split('T')[0]} to ${new Date(endDate.getTime() - 86400000).toISOString().split('T')[0]}`,
        { align: 'center' }
      );
    doc.text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown();

    // Horizontal rule
    doc
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown();

    // Summary section
    doc.fontSize(14).font('Helvetica-Bold').text('Summary');
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Total Transactions: ${sales.length}`);
    doc.text(`Total Revenue: ₹${totalRevenue.toFixed(2)}`);
    doc.text(`Total GST: ₹${totalGst.toFixed(2)}`);
    doc.text(`Total Discount: ₹${totalDiscount.toFixed(2)}`);
    doc.moveDown();

    // Sales table header
    doc.fontSize(14).font('Helvetica-Bold').text('Transaction Details');
    doc.moveDown(0.5);

    // Table header
    const tableTop = doc.y;
    const colWidths = [90, 80, 110, 80, 80, 80];
    const headers = ['Invoice', 'Date', 'Customer', 'Items', 'GST', 'Total'];

    doc.fontSize(9).font('Helvetica-Bold');
    let xPos = 50;
    headers.forEach((header, i) => {
      doc.text(header, xPos, tableTop, { width: colWidths[i] });
      xPos += colWidths[i];
    });

    doc
      .moveTo(50, tableTop + 15)
      .lineTo(545, tableTop + 15)
      .stroke();

    // Table rows
    doc.font('Helvetica').fontSize(8);
    let yPos = tableTop + 20;

    for (const sale of sales) {
      // Check if we need a new page
      if (yPos > 720) {
        doc.addPage();
        yPos = 50;
      }

      xPos = 50;
      const saleDate = new Date(sale.createdAt).toLocaleDateString('en-IN');
      const customerName = sale.customer?.name || 'Walk-in';
      const itemCount = sale.items.length;

      doc.text(sale.invoiceNumber, xPos, yPos, { width: colWidths[0] });
      xPos += colWidths[0];
      doc.text(saleDate, xPos, yPos, { width: colWidths[1] });
      xPos += colWidths[1];
      doc.text(customerName, xPos, yPos, { width: colWidths[2] });
      xPos += colWidths[2];
      doc.text(itemCount.toString(), xPos, yPos, { width: colWidths[3] });
      xPos += colWidths[3];
      doc.text(`₹${sale.totalGst.toFixed(2)}`, xPos, yPos, { width: colWidths[4] });
      xPos += colWidths[4];
      doc.text(`₹${sale.grandTotal.toFixed(2)}`, xPos, yPos, { width: colWidths[5] });

      yPos += 15;
    }

    // Footer
    doc.moveDown(2);
    doc
      .fontSize(8)
      .font('Helvetica')
      .text('This is a computer-generated report.', 50, doc.y, {
        align: 'center',
      });

    // Finalize the PDF
    doc.end();
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export sales report as Excel (XLSX)
 * @route   GET /api/reports/export/excel
 * @access  Private
 */
const exportExcel = async (req, res, next) => {
  try {
    const { startDate, endDate } = parseDateRange(req.query);

    // Fetch sales data
    const sales = await Sale.find({
      createdAt: { $gte: startDate, $lt: endDate },
      status: 'completed',
    })
      .populate('customer', 'name')
      .populate('cashier', 'name')
      .sort({ createdAt: -1 })
      .lean();

    // Create workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Smart Cloud POS';
    workbook.created = new Date();

    // --- Summary Sheet ---
    const summarySheet = workbook.addWorksheet('Summary');

    const totalRevenue = sales.reduce((sum, s) => sum + s.grandTotal, 0);
    const totalGst = sales.reduce((sum, s) => sum + s.totalGst, 0);
    const totalDiscount = sales.reduce((sum, s) => sum + s.totalDiscount, 0);

    summarySheet.addRow(['Smart Cloud POS - Sales Report']);
    summarySheet.addRow([
      `Period: ${startDate.toISOString().split('T')[0]} to ${new Date(endDate.getTime() - 86400000).toISOString().split('T')[0]}`,
    ]);
    summarySheet.addRow([]);
    summarySheet.addRow(['Metric', 'Value']);
    summarySheet.addRow(['Total Transactions', sales.length]);
    summarySheet.addRow(['Total Revenue (₹)', totalRevenue.toFixed(2)]);
    summarySheet.addRow(['Total GST (₹)', totalGst.toFixed(2)]);
    summarySheet.addRow(['Total Discount (₹)', totalDiscount.toFixed(2)]);
    summarySheet.addRow(['Average Order Value (₹)', sales.length > 0 ? (totalRevenue / sales.length).toFixed(2) : '0.00']);

    // Style the summary header
    summarySheet.getRow(1).font = { bold: true, size: 14 };
    summarySheet.getRow(4).font = { bold: true };
    summarySheet.getColumn(1).width = 25;
    summarySheet.getColumn(2).width = 20;

    // --- Transactions Sheet ---
    const transSheet = workbook.addWorksheet('Transactions');

    // Define columns
    transSheet.columns = [
      { header: 'Invoice Number', key: 'invoice', width: 20 },
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Customer', key: 'customer', width: 20 },
      { header: 'Cashier', key: 'cashier', width: 20 },
      { header: 'Items', key: 'items', width: 8 },
      { header: 'Subtotal (₹)', key: 'subtotal', width: 15 },
      { header: 'GST (₹)', key: 'gst', width: 12 },
      { header: 'Discount (₹)', key: 'discount', width: 12 },
      { header: 'Grand Total (₹)', key: 'grandTotal', width: 15 },
      { header: 'Payment Method', key: 'paymentMethod', width: 18 },
      { header: 'Status', key: 'status', width: 12 },
    ];

    // Style header row
    transSheet.getRow(1).font = { bold: true };
    transSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' },
    };
    transSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    // Add data rows
    for (const sale of sales) {
      const paymentMethods = sale.payments
        .map((p) => `${p.method}: ₹${p.amount.toFixed(2)}`)
        .join(', ');

      transSheet.addRow({
        invoice: sale.invoiceNumber,
        date: new Date(sale.createdAt).toLocaleDateString('en-IN'),
        customer: sale.customer?.name || 'Walk-in',
        cashier: sale.cashier?.name || 'N/A',
        items: sale.items.length,
        subtotal: sale.subtotal.toFixed(2),
        gst: sale.totalGst.toFixed(2),
        discount: sale.totalDiscount.toFixed(2),
        grandTotal: sale.grandTotal.toFixed(2),
        paymentMethod: paymentMethods,
        status: sale.status,
      });
    }

    // --- Item Details Sheet ---
    const itemSheet = workbook.addWorksheet('Item Details');
    itemSheet.columns = [
      { header: 'Invoice', key: 'invoice', width: 20 },
      { header: 'Product', key: 'product', width: 25 },
      { header: 'Quantity', key: 'quantity', width: 10 },
      { header: 'Price (₹)', key: 'price', width: 12 },
      { header: 'GST Rate (%)', key: 'gstRate', width: 12 },
      { header: 'GST (₹)', key: 'gstAmount', width: 12 },
      { header: 'Discount (₹)', key: 'discount', width: 12 },
      { header: 'Total (₹)', key: 'total', width: 12 },
    ];

    itemSheet.getRow(1).font = { bold: true };
    itemSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' },
    };
    itemSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    for (const sale of sales) {
      for (const item of sale.items) {
        itemSheet.addRow({
          invoice: sale.invoiceNumber,
          product: item.productName,
          quantity: item.quantity,
          price: item.price.toFixed(2),
          gstRate: item.gstRate,
          gstAmount: item.gstAmount.toFixed(2),
          discount: item.discount.toFixed(2),
          total: item.total.toFixed(2),
        });
      }
    }

    // Set response headers for Excel download
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=sales-report-${startDate.toISOString().split('T')[0]}.xlsx`
    );

    // Write the workbook to the response stream
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSalesReport,
  getGstReport,
  getProfitReport,
  getExpenseReport,
  exportPDF,
  exportExcel,
};
