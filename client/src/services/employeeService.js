/**
 * Employee Service
 * -------------------------------------------------
 */

import api from './api';

const employeeService = {
  /** List employees with filters */
  getEmployees: (params = {}) =>
    api.get('/api/employees', { params }),

  /** Get a single employee */
  getEmployee: (id) =>
    api.get(`/api/employees/${id}`),

  /** Create a new employee */
  createEmployee: (data) =>
    api.post('/api/employees', data),

  /** Update an employee */
  updateEmployee: (id, data) =>
    api.put(`/api/employees/${id}`, data),

  /** Delete an employee */
  deleteEmployee: (id) =>
    api.delete(`/api/employees/${id}`),
};

export default employeeService;
