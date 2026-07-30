/**
 * Product Service
 * -------------------------------------------------
 */

import api from './api';

const productService = {
  /** List products with optional filters */
  getProducts: (params = {}) =>
    api.get('/api/products', { params }),

  /** Get a single product by ID */
  getProduct: (id) =>
    api.get(`/api/products/${id}`),

  /** Create a new product (multipart for image uploads) */
  createProduct: (formData) =>
    api.post('/api/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** Update an existing product (multipart for image uploads) */
  updateProduct: (id, formData) =>
    api.put(`/api/products/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /** Delete a product */
  deleteProduct: (id) =>
    api.delete(`/api/products/${id}`),
};

export default productService;
