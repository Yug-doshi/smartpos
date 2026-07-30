/**
 * Customer Service
 * -------------------------------------------------
 */

import api from './api';

const customerService = {
  /** List customers with filters */
  getCustomers: (params = {}) =>
    api.get('/api/customers', { params }),

  /** Get a single customer */
  getCustomer: (id) =>
    api.get(`/api/customers/${id}`),

  /** Create a new customer */
  createCustomer: (data) =>
    api.post('/api/customers', data),

  /** Update a customer */
  updateCustomer: (id, data) =>
    api.put(`/api/customers/${id}`, data),

  /** Delete a customer */
  deleteCustomer: (id) =>
    api.delete(`/api/customers/${id}`),

  /** Get purchase history for a customer */
  getCustomerPurchases: (id, params = {}) =>
    api.get(`/api/customers/${id}/purchases`, { params }),
};

export default customerService;
