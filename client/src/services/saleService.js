/**
 * Sale Service
 * -------------------------------------------------
 */

import api from './api';

const saleService = {
  /** List sales with filters */
  getSales: (params = {}) =>
    api.get('/api/sales', { params }),

  /** Get a single sale */
  getSale: (id) =>
    api.get(`/api/sales/${id}`),

  /** Create a new sale / invoice */
  createSale: (data) =>
    api.post('/api/sales', data),

  /** Get daily sales report */
  getDailySales: (date) =>
    api.get('/api/sales/report/daily', { params: { date } }),

  /** Refund a sale */
  refundSale: (id) =>
    api.put(`/api/sales/${id}/refund`),
};

export default saleService;
