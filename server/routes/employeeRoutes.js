const express = require('express');
const {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router
  .route('/')
  .get(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager'),
    getEmployees
  )
  .post(
    protect,
    authorize('super_admin', 'business_owner'),
    createEmployee
  );

router
  .route('/:id')
  .get(
    protect,
    authorize('super_admin', 'business_owner', 'store_manager'),
    getEmployee
  )
  .put(
    protect,
    authorize('super_admin', 'business_owner'),
    updateEmployee
  )
  .delete(
    protect,
    authorize('super_admin', 'business_owner'),
    deleteEmployee
  );

module.exports = router;
