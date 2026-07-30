/**
 * Inventory Controller
 * Manages stock movements (in/out) and low-stock alerts.
 * Stock-in increments product stock; stock-out decrements it.
 */
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 * @desc    Get all inventory movements with pagination and filters
 * @route   GET /api/inventory
 * @access  Private
 */
const getInventory = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    // Filter by movement type
    if (req.query.type && ['stock_in', 'stock_out'].includes(req.query.type)) {
      filter.type = req.query.type;
    }

    // Filter by product
    if (req.query.product) {
      filter.product = req.query.product;
    }

    const [records, total] = await Promise.all([
      Inventory.find(filter)
        .populate('product', 'name sku stock')
        .populate('supplier', 'name company')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Inventory.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: records.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add stock to a product (stock in)
 * @route   POST /api/inventory/stock-in
 * @access  Private (super_admin, business_owner, store_manager, inventory_manager)
 */
const addStockIn = async (req, res, next) => {
  try {
    const { product: productId, quantity, reason, supplier, purchasePrice, reference, notes } = req.body;

    // Validate product exists
    const product = await Product.findById(productId);
    if (!product) {
      return next(new ErrorResponse('Product not found', 404));
    }

    if (!quantity || quantity < 1) {
      return next(new ErrorResponse('Quantity must be at least 1', 400));
    }

    // Create the inventory record
    const inventoryRecord = await Inventory.create({
      product: productId,
      type: 'stock_in',
      quantity,
      reason: reason || 'Stock replenishment',
      supplier,
      purchasePrice,
      reference,
      notes,
      createdBy: req.user._id,
    });

    // INCREMENT the product's stock
    product.stock += quantity;
    await product.save();

    // Populate for the response
    await inventoryRecord.populate('product', 'name sku stock');
    await inventoryRecord.populate('supplier', 'name company');

    res.status(201).json({
      success: true,
      message: `${quantity} units added to ${product.name}. New stock: ${product.stock}`,
      data: inventoryRecord,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove stock from a product (stock out)
 * @route   POST /api/inventory/stock-out
 * @access  Private (super_admin, business_owner, store_manager, inventory_manager)
 */
const addStockOut = async (req, res, next) => {
  try {
    const { product: productId, quantity, reason, reference, notes } = req.body;

    // Validate product exists
    const product = await Product.findById(productId);
    if (!product) {
      return next(new ErrorResponse('Product not found', 404));
    }

    if (!quantity || quantity < 1) {
      return next(new ErrorResponse('Quantity must be at least 1', 400));
    }

    // Check sufficient stock
    if (product.stock < quantity) {
      return next(
        new ErrorResponse(
          `Insufficient stock. Current stock: ${product.stock}, requested: ${quantity}`,
          400
        )
      );
    }

    // Create the inventory record
    const inventoryRecord = await Inventory.create({
      product: productId,
      type: 'stock_out',
      quantity,
      reason: reason || 'Manual stock removal',
      reference,
      notes,
      createdBy: req.user._id,
    });

    // DECREMENT the product's stock
    product.stock -= quantity;
    await product.save();

    // Populate for the response
    await inventoryRecord.populate('product', 'name sku stock');

    res.status(201).json({
      success: true,
      message: `${quantity} units removed from ${product.name}. New stock: ${product.stock}`,
      data: inventoryRecord,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get products with low stock
 * @route   GET /api/inventory/low-stock
 * @access  Private
 */
const getLowStockProducts = async (req, res, next) => {
  try {
    // Find products where current stock is at or below the low stock threshold
    const products = await Product.find({
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .populate('category', 'name')
      .sort({ stock: 1 }) // Most critical (lowest stock) first
      .lean();

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInventory,
  addStockIn,
  addStockOut,
  getLowStockProducts,
};
