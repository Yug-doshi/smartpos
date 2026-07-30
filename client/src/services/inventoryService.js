/**
 * Inventory Service
 * -------------------------------------------------
 */

import api from './api';

const inventoryService = {
  /** List inventory records with filters */
  getInventory: (params = {}) =>
    api.get('/api/inventory', { params }),

  /** Record stock-in (purchase / restock) */
  addStockIn: (data) =>
    api.post('/api/inventory/stock-in', data),

  /** Record stock-out (damage / loss) */
  addStockOut: (data) =>
    api.post('/api/inventory/stock-out', data),

  /** Get products below their reorder level */
  getLowStock: () =>
    api.get('/api/inventory/low-stock'),
};

export default inventoryService;
