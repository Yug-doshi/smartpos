/**
 * Dashboard Service
 * -------------------------------------------------
 */

import api from './api';

const dashboardService = {
  /** Fetch aggregated dashboard statistics */
  getDashboardStats: () =>
    api.get('/api/dashboard'),
};

export default dashboardService;
