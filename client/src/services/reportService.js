/**
 * Report Service
 * -------------------------------------------------
 */

import api from './api';

const reportService = {
  /** Sales report with date range */
  getSalesReport: (params = {}) =>
    api.get('/api/reports/sales', { params }),

  /** GST report */
  getGstReport: (params = {}) =>
    api.get('/api/reports/gst', { params }),

  /** Profit & loss report */
  getProfitReport: (params = {}) =>
    api.get('/api/reports/profit', { params }),

  /** Expense breakdown report */
  getExpenseReport: (params = {}) =>
    api.get('/api/reports/expenses', { params }),

  /** Export report as PDF (returns blob) */
  exportPDF: (params = {}) =>
    api.get('/api/reports/export/pdf', {
      params,
      responseType: 'blob',
    }),

  /** Export report as Excel (returns blob) */
  exportExcel: (params = {}) =>
    api.get('/api/reports/export/excel', {
      params,
      responseType: 'blob',
    }),
};

export default reportService;
