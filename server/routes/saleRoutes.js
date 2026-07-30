const express = require('express');
const {
  createSale,
  getSales,
  getSale,
  getDailySales,
  refundSale,
} = require('../controllers/saleController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/report/daily', protect, getDailySales);

router
  .route('/')
  .get(protect, getSales)
  .post(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager', 'cashier'),
    createSale
  );

router.get('/:id', protect, getSale);
router.put(
  '/:id/refund',
  protect,
  authorize('super_admin', 'business_owner', 'store_manager'),
  refundSale
);

module.exports = router;
