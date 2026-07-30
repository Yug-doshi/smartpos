const express = require('express');
const {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router
  .route('/')
  .get(protect, getCategories)
  .post(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager'),
    upload,
    createCategory
  );

router
  .route('/:id')
  .get(protect, getCategory)
  .put(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager'),
    upload,
    updateCategory
  )
  .delete(protect, authorize('super_admin', 'business_owner'), deleteCategory);

module.exports = router;
