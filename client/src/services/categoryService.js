/**
 * Category Service
 * -------------------------------------------------
 */

import api from './api';

const categoryService = {
  /** List all categories */
  getCategories: () =>
    api.get('/api/categories'),

  /** Get a single category */
  getCategory: (id) =>
    api.get(`/api/categories/${id}`),

  /** Create a new category */
  createCategory: (data) =>
    api.post('/api/categories', data),

  /** Update a category */
  updateCategory: (id, data) =>
    api.put(`/api/categories/${id}`, data),

  /** Delete a category */
  deleteCategory: (id) =>
    api.delete(`/api/categories/${id}`),
};

export default categoryService;
