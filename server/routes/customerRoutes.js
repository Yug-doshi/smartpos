const express = require('express');
const {
  getCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerPurchases,
} = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router
  .route('/')
  .get(protect, getCustomers)
  .post(protect, createCustomer);

router.get('/:id/purchases', protect, getCustomerPurchases);

router
  .route('/:id')
  .get(protect, getCustomer)
  .put(protect, updateCustomer)
  .delete(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager'),
    deleteCustomer
  );

module.exports = router;
