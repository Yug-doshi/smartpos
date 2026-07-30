/**
 * Expense Service
 * -------------------------------------------------
 */

import api from './api';

const expenseService = {
  /** List expenses with filters */
  getExpenses: (params = {}) =>
    api.get('/api/expenses', { params }),

  /** Get a single expense */
  getExpense: (id) =>
    api.get(`/api/expenses/${id}`),

  /** Create a new expense */
  createExpense: (data) =>
    api.post('/api/expenses', data),

  /** Update an expense */
  updateExpense: (id, data) =>
    api.put(`/api/expenses/${id}`, data),

  /** Delete an expense */
  deleteExpense: (id) =>
    api.delete(`/api/expenses/${id}`),

  /** Get expense statistics */
  getExpenseStats: (params = {}) =>
    api.get('/api/expenses/stats', { params }),
};

export default expenseService;
