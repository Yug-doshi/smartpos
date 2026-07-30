const express = require('express');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router
  .route('/')
  .get(protect, getProducts)
  .post(
    protect,
    authorize(
      'super_admin',
      'business_owner',
      'store_manager',
      'inventory_manager'
    ),
    upload,
    createProduct
  );

router
  .route('/:id')
  .get(protect, getProduct)
  .put(
    protect,
    authorize(
      'super_admin',
      'business_owner',
      'store_manager',
      'inventory_manager'
    ),
    upload,
    updateProduct
  )
  .delete(
    protect,
    authorize('super_admin', 'business_owner'),
    deleteProduct
  );

module.exports = router;
