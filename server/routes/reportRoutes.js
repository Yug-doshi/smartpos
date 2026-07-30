const express = require('express');
const {
  getSalesReport,
  getGstReport,
  getProfitReport,
  getExpenseReport,
  exportPDF,
  exportExcel,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(
  protect,
  authorize('super_admin', 'business_owner', 'store_manager', 'accountant')
);

router.get('/sales', getSalesReport);
router.get('/gst', getGstReport);
router.get('/profit', getProfitReport);
router.get('/expenses', getExpenseReport);
router.get('/export/pdf', exportPDF);
router.get('/export/excel', exportExcel);

module.exports = router;
