const express = require('express');
const {
  analyzeQuery,
  analyzeSales,
  restockRecommendations,
  complementaryProducts,
  predictSales,
} = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(
  protect,
  authorize('super_admin', 'business_owner', 'store_manager', 'inventory_manager')
);

router.post('/analyze', analyzeQuery);
router.get('/sales-analysis', analyzeSales);
router.get('/restock', restockRecommendations);
router.post('/complementary', complementaryProducts);
router.get('/predict-sales', predictSales);

module.exports = router;
