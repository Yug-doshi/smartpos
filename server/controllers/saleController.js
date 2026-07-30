/**
 * Sale Controller
 * Handles sale creation with invoice generation, GST calculations,
 * payment validation, stock decrements, and customer loyalty points.
 * Also supports retrieving sales, daily reports, and refunds.
 */
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 * Generate a unique invoice number in format: INV-YYYYMMDD-XXXX
 * @returns {string} Unique invoice number
 */
const generateInvoiceNumber = async () => {
  const now = new Date();
  const dateStr =
    now.getFullYear().toString() +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0');

  // Count today's sales to generate sequential number
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const todayCount = await Sale.countDocuments({
    createdAt: { $gte: todayStart, $lt: todayEnd },
  });

  const seq = (todayCount + 1).toString().padStart(4, '0');
  return `INV-${dateStr}-${seq}`;
};

/**
 * @desc    Create a new sale transaction
 * @route   POST /api/sales
 * @access  Private (super_admin, business_owner, store_manager, cashier)
 */
const createSale = async (req, res, next) => {
  try {
    const { items, payments, customer: customerId, notes } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return next(new ErrorResponse('Sale must include at least one item', 400));
    }

    if (!payments || !Array.isArray(payments) || payments.length === 0) {
      return next(new ErrorResponse('At least one payment method is required', 400));
    }

    // Process each sale item: validate product, calculate totals
    let subtotal = 0;
    let totalGst = 0;
    let totalDiscount = 0;
    const processedItems = [];

    for (const item of items) {
      const product = await Product.findById(item.product);

      if (!product) {
        return next(
          new ErrorResponse(`Product not found: ${item.product}`, 404)
        );
      }

      if (!product.isActive) {
        return next(
          new ErrorResponse(`Product is inactive: ${product.name}`, 400)
        );
      }

      // Validate sufficient stock
      if (product.stock < item.quantity) {
        return next(
          new ErrorResponse(
            `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`,
            400
          )
        );
      }

      // Calculate item-level financials
      const itemPrice = item.price || product.price;
      const itemCostPrice = product.costPrice;
      const itemGstRate = product.gstRate;
      const itemDiscount = item.discount || 0;
      const itemSubtotal = itemPrice * item.quantity;
      const itemGstAmount = (itemSubtotal * itemGstRate) / 100;
      const itemTotal = itemSubtotal + itemGstAmount - itemDiscount;

      processedItems.push({
        product: product._id,
        productName: product.name,
        quantity: item.quantity,
        price: itemPrice,
        costPrice: itemCostPrice,
        gstRate: itemGstRate,
        gstAmount: itemGstAmount,
        discount: itemDiscount,
        total: itemTotal,
      });

      subtotal += itemSubtotal;
      totalGst += itemGstAmount;
      totalDiscount += itemDiscount;
    }

    const grandTotal = subtotal + totalGst - totalDiscount;

    // Validate payment amounts sum equals grandTotal (allow small floating-point tolerance)
    const totalPayment = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    if (Math.abs(totalPayment - grandTotal) > 0.01) {
      return next(
        new ErrorResponse(
          `Payment total (₹${totalPayment.toFixed(2)}) does not match grand total (₹${grandTotal.toFixed(2)})`,
          400
        )
      );
    }

    // Generate unique invoice number
    const invoiceNumber = await generateInvoiceNumber();

    // Create the sale
    const sale = await Sale.create({
      invoiceNumber,
      items: processedItems,
      subtotal,
      totalGst,
      totalDiscount,
      grandTotal,
      payments,
      customer: customerId || undefined,
      cashier: req.user._id,
      notes,
    });

    // Decrement product stock for each item
    for (const item of processedItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }

    // Update customer stats if a customer was specified
    if (customerId) {
      const loyaltyPointsEarned = Math.floor(grandTotal / 100); // 1 point per ₹100 spent
      await Customer.findByIdAndUpdate(customerId, {
        $inc: {
          totalPurchases: 1,
          totalSpent: grandTotal,
          loyaltyPoints: loyaltyPointsEarned,
        },
      });
    }

    // Populate for the response
    await sale.populate('customer', 'name phone');
    await sale.populate('cashier', 'name');

    res.status(201).json({
      success: true,
      message: 'Sale completed successfully',
      data: sale,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all sales with pagination and date range filter
 * @route   GET /api/sales
 * @access  Private
 */
const getSales = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) {
        filter.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        const endDate = new Date(req.query.endDate);
        endDate.setDate(endDate.getDate() + 1); // Include the end date
        filter.createdAt.$lt = endDate;
      }
    }

    // Status filter
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [sales, total] = await Promise.all([
      Sale.find(filter)
        .populate('customer', 'name phone')
        .populate('cashier', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Sale.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: sales.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: sales,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single sale by ID
 * @route   GET /api/sales/:id
 * @access  Private
 */
const getSale = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('customer', 'name phone email')
      .populate('cashier', 'name email');

    if (!sale) {
      return next(new ErrorResponse('Sale not found', 404));
    }

    res.status(200).json({
      success: true,
      data: sale,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get daily sales summary for a specific date
 * @route   GET /api/sales/report/daily
 * @access  Private
 */
const getDailySales = async (req, res, next) => {
  try {
    // Default to today if no date provided
    const dateStr = req.query.date || new Date().toISOString().split('T')[0];
    const dayStart = new Date(dateStr);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const [summary] = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: dayStart, $lt: dayEnd },
          status: 'completed',
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: 1 },
          totalRevenue: { $sum: '$grandTotal' },
          totalGst: { $sum: '$totalGst' },
          totalDiscount: { $sum: '$totalDiscount' },
          avgOrderValue: { $avg: '$grandTotal' },
        },
      },
    ]);

    // Payment method breakdown
    const paymentBreakdown = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: dayStart, $lt: dayEnd },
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

    res.status(200).json({
      success: true,
      data: {
        date: dateStr,
        summary: summary || {
          totalSales: 0,
          totalRevenue: 0,
          totalGst: 0,
          totalDiscount: 0,
          avgOrderValue: 0,
        },
        paymentBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Refund a sale
 * @route   PUT /api/sales/:id/refund
 * @access  Private (super_admin, business_owner, store_manager)
 */
const refundSale = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return next(new ErrorResponse('Sale not found', 404));
    }

    if (sale.status === 'refunded') {
      return next(new ErrorResponse('This sale has already been refunded', 400));
    }

    if (sale.status === 'cancelled') {
      return next(new ErrorResponse('Cannot refund a cancelled sale', 400));
    }

    // Mark sale as refunded
    sale.status = 'refunded';
    await sale.save();

    // Restore product stock for each item
    for (const item of sale.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    // Reverse customer stats if applicable
    if (sale.customer) {
      const loyaltyPointsToDeduct = Math.floor(sale.grandTotal / 100);
      await Customer.findByIdAndUpdate(sale.customer, {
        $inc: {
          totalPurchases: -1,
          totalSpent: -sale.grandTotal,
          loyaltyPoints: -loyaltyPointsToDeduct,
        },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Sale refunded successfully. Stock has been restored.',
      data: sale,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSale,
  getSales,
  getSale,
  getDailySales,
  refundSale,
};
