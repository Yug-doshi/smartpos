const express = require('express');
const {
  getInventory,
  addStockIn,
  addStockOut,
  getLowStockProducts,
} = require('../controllers/inventoryController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, getInventory);
router.get('/low-stock', protect, getLowStockProducts);
router.post(
  '/stock-in',
  protect,
  authorize(
    'super_admin',
    'business_owner',
    'store_manager',
    'inventory_manager'
  ),
  addStockIn
);
router.post(
  '/stock-out',
  protect,
  authorize(
    'super_admin',
    'business_owner',
    'store_manager',
    'inventory_manager'
  ),
  addStockOut
);

module.exports = router;
