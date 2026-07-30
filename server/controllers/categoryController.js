/**
 * Category Controller
 * CRUD operations for product categories.
 * Includes product count per category and image upload support.
 */
const Category = require('../models/Category');
const Product = require('../models/Product');
const ErrorResponse = require('../utils/ErrorResponse');
const { uploadToCloudinary } = require('../middleware/upload');

/**
 * @desc    Get all active categories with product count
 * @route   GET /api/categories
 * @access  Private
 */
const getCategories = async (req, res, next) => {
  try {
    // Use aggregation to get categories with their product counts
    const categories = await Category.aggregate([
      // Optionally filter by active status
      {
        $match: {
          isActive: req.query.all === 'true' ? {} : { $eq: true },
        },
      },
      // Left join with products collection to count products per category
      {
        $lookup: {
          from: 'products',
          let: { categoryId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$category', '$$categoryId'] },
                    { $eq: ['$isActive', true] },
                  ],
                },
              },
            },
            { $count: 'count' },
          ],
          as: 'productData',
        },
      },
      // Add the product count field
      {
        $addFields: {
          productCount: {
            $ifNull: [{ $arrayElemAt: ['$productData.count', 0] }, 0],
          },
        },
      },
      // Remove the temporary lookup array
      { $project: { productData: 0 } },
      // Sort by name
      { $sort: { name: 1 } },
    ]);

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single category by ID
 * @route   GET /api/categories/:id
 * @access  Private
 */
const getCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return next(new ErrorResponse('Category not found', 404));
    }

    // Also get the count of products in this category
    const productCount = await Product.countDocuments({
      category: category._id,
      isActive: true,
    });

    res.status(200).json({
      success: true,
      data: {
        ...category.toObject(),
        productCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new category
 * @route   POST /api/categories
 * @access  Private (super_admin, business_owner, store_manager)
 */
const createCategory = async (req, res, next) => {
  try {
    const categoryData = { ...req.body };

    // Handle optional image upload
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'smartpos/categories');
      categoryData.image = result.url;
    }

    const category = await Category.create(categoryData);

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a category
 * @route   PUT /api/categories/:id
 * @access  Private (super_admin, business_owner, store_manager)
 */
const updateCategory = async (req, res, next) => {
  try {
    let category = await Category.findById(req.params.id);

    if (!category) {
      return next(new ErrorResponse('Category not found', 404));
    }

    const updateData = { ...req.body };

    // Handle optional image upload
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'smartpos/categories');
      updateData.image = result.url;
    }

    category = await Category.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a category
 * @route   DELETE /api/categories/:id
 * @access  Private (super_admin, business_owner)
 */
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return next(new ErrorResponse('Category not found', 404));
    }

    // Check if any active products exist in this category
    const productCount = await Product.countDocuments({
      category: category._id,
      isActive: true,
    });

    if (productCount > 0) {
      return next(
        new ErrorResponse(
          `Cannot delete category. ${productCount} active product(s) are assigned to it. Reassign or delete them first.`,
          400
        )
      );
    }

    await Category.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
};
