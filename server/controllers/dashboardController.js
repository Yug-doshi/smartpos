/**
 * Dashboard Controller
 * Provides aggregated statistics for the admin dashboard:
 * today's sales, monthly revenue, product/customer counts,
 * low stock alerts, recent transactions, top products, and sales trend.
 */
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Expense = require('../models/Expense');

/**
 * @desc    Get comprehensive dashboard statistics
 * @route   GET /api/dashboard
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    // --- Date boundaries ---
    const now = new Date();

    // Today: midnight to midnight
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    // This month: first day of current month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // 7 days ago for the trend chart
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // --- Run all queries in parallel for performance ---
    const [
      todaySalesAgg,
      monthRevenueAgg,
      totalProducts,
      totalCustomers,
      lowStockProducts,
      recentTransactions,
      topSellingProducts,
      salesLast7Days,
      totalExpensesThisMonth,
    ] = await Promise.all([
      // 1. Today's sales: count and total revenue
      Sale.aggregate([
        {
          $match: {
            createdAt: { $gte: todayStart, $lt: todayEnd },
            status: 'completed',
          },
        },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            revenue: { $sum: '$grandTotal' },
          },
        },
      ]),

      // 2. This month's total revenue
      Sale.aggregate([
        {
          $match: {
            createdAt: { $gte: monthStart },
            status: 'completed',
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: '$grandTotal' },
          },
        },
      ]),

      // 3. Total active products count
      Product.countDocuments({ isActive: true }),

      // 4. Total customers count
      Customer.countDocuments(),

      // 5. Low stock products (stock at or below threshold)
      Product.find({
        isActive: true,
        $expr: { $lte: ['$stock', '$lowStockThreshold'] },
      })
        .select('name sku stock lowStockThreshold category')
        .populate('category', 'name')
        .limit(20)
        .lean(),

      // 6. Recent 10 transactions
      Sale.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('customer', 'name phone')
        .populate('cashier', 'name')
        .select('invoiceNumber grandTotal status createdAt customer cashier payments')
        .lean(),

      // 7. Top 5 selling products (by total quantity sold)
      Sale.aggregate([
        { $match: { status: 'completed' } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            productName: { $first: '$items.productName' },
            totalQuantity: { $sum: '$items.quantity' },
            totalRevenue: { $sum: '$items.total' },
          },
        },
        { $sort: { totalQuantity: -1 } },
        { $limit: 5 },
      ]),

      // 8. Sales data for last 7 days (grouped by date)
      Sale.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
            status: 'completed',
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            sales: { $sum: 1 },
            revenue: { $sum: '$grandTotal' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // 9. This month's total expenses
      Expense.aggregate([
        {
          $match: {
            date: { $gte: monthStart },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' },
          },
        },
      ]),
    ]);

    // --- Format the response ---
    const todaySales = todaySalesAgg[0] || { count: 0, revenue: 0 };
    const monthRevenue = monthRevenueAgg[0]?.revenue || 0;
    const monthExpenses = totalExpensesThisMonth[0]?.total || 0;

    res.status(200).json({
      success: true,
      data: {
        todaySales: {
          count: todaySales.count,
          revenue: todaySales.revenue,
        },
        monthRevenue,
        monthExpenses,
        totalProducts,
        totalCustomers,
        lowStockProducts,
        recentTransactions,
        topSellingProducts,
        salesLast7Days,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
