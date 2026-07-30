/**
 * Supplier Service
 * -------------------------------------------------
 */

import api from './api';

const supplierService = {
  /** List suppliers with filters */
  getSuppliers: (params = {}) =>
    api.get('/api/suppliers', { params }),

  /** Get a single supplier */
  getSupplier: (id) =>
    api.get(`/api/suppliers/${id}`),

  /** Create a new supplier */
  createSupplier: (data) =>
    api.post('/api/suppliers', data),

  /** Update a supplier */
  updateSupplier: (id, data) =>
    api.put(`/api/suppliers/${id}`, data),

  /** Delete a supplier */
  deleteSupplier: (id) =>
    api.delete(`/api/suppliers/${id}`),

  /** Get purchase orders for a supplier */
  getSupplierPurchases: (id, params = {}) =>
    api.get(`/api/suppliers/${id}/purchases`, { params }),
};

export default supplierService;
