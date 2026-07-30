/**
 * AI Service
 * -------------------------------------------------
 * Wraps all AI / ML analytics endpoints.
 */

import api from './api';

const aiService = {
  /** Ask a natural-language business question */
  analyzeQuery: (question) =>
    api.post('/api/ai/analyze', { question }),

  /** Get automated sales analysis */
  analyzeSales: () =>
    api.get('/api/ai/sales-analysis'),

  /** Get AI-powered restock recommendations */
  getRestockRecommendations: () =>
    api.get('/api/ai/restock'),

  /** Find complementary products based on IDs */
  getComplementaryProducts: (productIds) =>
    api.post('/api/ai/complementary', { productIds }),

  /** Get sales predictions / forecasting */
  predictSales: () =>
    api.get('/api/ai/predict-sales'),
};

export default aiService;
