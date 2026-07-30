/**
 * Authentication Service
 * -------------------------------------------------
 * Wraps all auth-related API calls.
 */

import api from './api';

const authService = {
  /** Login with email + password */
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),

  /** Logout current session */
  logout: () =>
    api.post('/api/auth/logout'),

  /** Get currently authenticated user */
  getMe: () =>
    api.get('/api/auth/me'),

  /** Request a password-reset email */
  forgotPassword: (email) =>
    api.post('/api/auth/forgot-password', { email }),

  /** Reset password using token */
  resetPassword: (token, password) =>
    api.put(`/api/auth/reset-password/${token}`, { password }),

  /** Register a new user */
  register: (userData) =>
    api.post('/api/auth/register', userData),
};

export default authService;
