/**
 * Product Controller
 * CRUD operations for products with image upload support,
 * pagination, search, filtering, and sorting.
 */
const Product = require('../models/Product');
const ErrorResponse = require('../utils/ErrorResponse');
const cloudinary = require('../config/cloudinary');
const { uploadToCloudinary } = require('../middleware/upload');

/**
 * @desc    Get all products with pagination, search, and filters
 * @route   GET /api/products
 * @access  Private
 */
const getProducts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    // Build the query filter
    const filter = {};

    // Search by name (case-insensitive regex)
    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: 'i' };
    }

    // Filter by category
    if (req.query.category) {
      filter.category = req.query.category;
    }

    // Filter by active status (default: show only active)
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    } else {
      filter.isActive = true;
    }

    // Determine sort order
    let sortOption = { createdAt: -1 }; // Default: newest first
    if (req.query.sort) {
      switch (req.query.sort) {
        case 'price_asc':
          sortOption = { price: 1 };
          break;
        case 'price_desc':
          sortOption = { price: -1 };
          break;
        case 'name_asc':
          sortOption = { name: 1 };
          break;
        case 'name_desc':
          sortOption = { name: -1 };
          break;
        case 'stock_asc':
          sortOption = { stock: 1 };
          break;
        case 'stock_desc':
          sortOption = { stock: -1 };
          break;
        default:
          sortOption = { createdAt: -1 };
      }
    }

    // Execute query and count in parallel
    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name')
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single product by ID
 * @route   GET /api/products/:id
 * @access  Private
 */
const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'category',
      'name'
    );

    if (!product) {
      return next(new ErrorResponse('Product not found', 404));
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new product
 * @route   POST /api/products
 * @access  Private (super_admin, business_owner, store_manager, inventory_manager)
 */
const createProduct = async (req, res, next) => {
  try {
    const productData = { ...req.body };

    // Handle image upload if a file was provided
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer);
      productData.images = [{ url: result.url, publicId: result.public_id }];
    }

    const product = await Product.create(productData);

    // Populate category for the response
    await product.populate('category', 'name');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a product
 * @route   PUT /api/products/:id
 * @access  Private (super_admin, business_owner, store_manager, inventory_manager)
 */
const updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return next(new ErrorResponse('Product not found', 404));
    }

    const updateData = { ...req.body };

    // Handle new image upload
    if (req.file) {
      // Delete old images from Cloudinary if they exist
      if (product.images && product.images.length > 0) {
        for (const img of product.images) {
          if (img.publicId) {
            try {
              await cloudinary.uploader.destroy(img.publicId);
            } catch (err) {
              console.error('Error deleting old image from Cloudinary:', err.message);
            }
          }
        }
      }

      // Upload new image
      const result = await uploadToCloudinary(req.file.buffer);
      updateData.images = [{ url: result.url, publicId: result.public_id }];
    }

    product = await Product.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    }).populate('category', 'name');

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a product (soft delete by default, hard delete with ?hard=true)
 * @route   DELETE /api/products/:id
 * @access  Private (super_admin, business_owner)
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return next(new ErrorResponse('Product not found', 404));
    }

    if (req.query.hard === 'true') {
      // Hard delete: remove from database and delete images from Cloudinary
      if (product.images && product.images.length > 0) {
        for (const img of product.images) {
          if (img.publicId) {
            try {
              await cloudinary.uploader.destroy(img.publicId);
            } catch (err) {
              console.error('Error deleting image from Cloudinary:', err.message);
            }
          }
        }
      }
      await Product.findByIdAndDelete(req.params.id);
    } else {
      // Soft delete: mark as inactive
      product.isActive = false;
      await product.save();
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
