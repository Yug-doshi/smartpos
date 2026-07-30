/**
 * Expense Controller
 * CRUD operations for expense tracking with category filtering,
 * date range queries, and monthly category breakdown.
 */
const Expense = require('../models/Expense');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 * @desc    Get all expenses with pagination, category, and date range filters
 * @route   GET /api/expenses
 * @access  Private
 */
const getExpenses = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    // Filter by expense category
    if (req.query.category) {
      filter.category = req.query.category;
    }

    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) {
        filter.date.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        const endDate = new Date(req.query.endDate);
        endDate.setDate(endDate.getDate() + 1);
        filter.date.$lt = endDate;
      }
    }

    const [expenses, total] = await Promise.all([
      Expense.find(filter)
        .populate('createdBy', 'name')
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Expense.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: expenses.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: expenses,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single expense by ID
 * @route   GET /api/expenses/:id
 * @access  Private
 */
const getExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id).populate(
      'createdBy',
      'name email'
    );

    if (!expense) {
      return next(new ErrorResponse('Expense not found', 404));
    }

    res.status(200).json({
      success: true,
      data: expense,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new expense
 * @route   POST /api/expenses
 * @access  Private (super_admin, business_owner, store_manager, accountant)
 */
const createExpense = async (req, res, next) => {
  try {
    // Set the creator to the logged-in user
    req.body.createdBy = req.user._id;

    const expense = await Expense.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Expense recorded successfully',
      data: expense,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an expense
 * @route   PUT /api/expenses/:id
 * @access  Private (super_admin, business_owner, store_manager, accountant)
 */
const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!expense) {
      return next(new ErrorResponse('Expense not found', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Expense updated successfully',
      data: expense,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an expense
 * @route   DELETE /api/expenses/:id
 * @access  Private (super_admin, business_owner)
 */
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return next(new ErrorResponse('Expense not found', 404));
    }

    await Expense.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Expense deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get expense statistics: monthly breakdown by category
 * @route   GET /api/expenses/stats
 * @access  Private
 */
const getExpenseStats = async (req, res, next) => {
  try {
    // Default to current year if not specified
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const yearStart = new Date(year, 0, 1);
    const yearEnd = new Date(year + 1, 0, 1);

    // Monthly breakdown by category
    const monthlyBreakdown = await Expense.aggregate([
      {
        $match: {
          date: { $gte: yearStart, $lt: yearEnd },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            category: '$category',
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.month': 1 },
      },
    ]);

    // Total by category for the year
    const categoryTotals = await Expense.aggregate([
      {
        $match: {
          date: { $gte: yearStart, $lt: yearEnd },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { total: -1 },
      },
    ]);

    // Grand total for the year
    const grandTotal = categoryTotals.reduce((sum, cat) => sum + cat.total, 0);

    res.status(200).json({
      success: true,
      data: {
        year,
        grandTotal,
        categoryTotals,
        monthlyBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseStats,
};
