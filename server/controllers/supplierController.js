/**
 * Supplier Controller
 * CRUD operations for supplier/vendor management.
 * Includes search, pagination, and purchase history.
 */
const Supplier = require('../models/Supplier');
const Inventory = require('../models/Inventory');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 * @desc    Get all suppliers with pagination and search
 * @route   GET /api/suppliers
 * @access  Private
 */
const getSuppliers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    // Search by name, company, or phone
    if (req.query.search) {
      const searchRegex = { $regex: req.query.search, $options: 'i' };
      filter.$or = [
        { name: searchRegex },
        { company: searchRegex },
        { phone: searchRegex },
      ];
    }

    // Filter by active status
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    const [suppliers, total] = await Promise.all([
      Supplier.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Supplier.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: suppliers.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: suppliers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single supplier by ID
 * @route   GET /api/suppliers/:id
 * @access  Private
 */
const getSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id).populate(
      'products',
      'name sku price stock'
    );

    if (!supplier) {
      return next(new ErrorResponse('Supplier not found', 404));
    }

    res.status(200).json({
      success: true,
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new supplier
 * @route   POST /api/suppliers
 * @access  Private (super_admin, business_owner, store_manager, inventory_manager)
 */
const createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a supplier
 * @route   PUT /api/suppliers/:id
 * @access  Private (super_admin, business_owner, store_manager, inventory_manager)
 */
const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!supplier) {
      return next(new ErrorResponse('Supplier not found', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a supplier
 * @route   DELETE /api/suppliers/:id
 * @access  Private (super_admin, business_owner)
 */
const deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return next(new ErrorResponse('Supplier not found', 404));
    }

    await Supplier.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get purchase history (stock_in records) for a supplier
 * @route   GET /api/suppliers/:id/purchases
 * @access  Private
 */
const getSupplierPurchases = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    // Verify supplier exists
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      return next(new ErrorResponse('Supplier not found', 404));
    }

    const filter = {
      supplier: req.params.id,
      type: 'stock_in',
    };

    const [purchases, total] = await Promise.all([
      Inventory.find(filter)
        .populate('product', 'name sku price')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Inventory.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: purchases.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: purchases,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierPurchases,
};
