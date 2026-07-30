const express = require('express');
const {
  getExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseStats,
} = require('../controllers/expenseController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', protect, getExpenseStats);

router
  .route('/')
  .get(protect, getExpenses)
  .post(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager', 'accountant'),
    createExpense
  );

router
  .route('/:id')
  .get(protect, getExpense)
  .put(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager', 'accountant'),
    updateExpense
  )
  .delete(
    protect,
    authorize('super_admin', 'business_owner'),
    deleteExpense
  );

module.exports = router;
