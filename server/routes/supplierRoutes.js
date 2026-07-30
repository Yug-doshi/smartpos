const express = require('express');
const {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierPurchases,
} = require('../controllers/supplierController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router
  .route('/')
  .get(protect, getSuppliers)
  .post(
    protect,
    authorize(
      'super_admin',
      'business_owner',
      'store_manager',
      'inventory_manager'
    ),
    createSupplier
  );

router.get('/:id/purchases', protect, getSupplierPurchases);

router
  .route('/:id')
  .get(protect, getSupplier)
  .put(
    protect,
    authorize(
      'super_admin',
      'business_owner',
      'store_manager',
      'inventory_manager'
    ),
    updateSupplier
  )
  .delete(
    protect,
    authorize('super_admin', 'business_owner'),
    deleteSupplier
  );

module.exports = router;
