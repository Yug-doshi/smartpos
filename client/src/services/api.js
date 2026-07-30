/**
 * Axios API Instance
 * -------------------------------------------------
 * Central HTTP client for all backend communication.
 * – Base URL points to the Express server on port 5000.
 * – Cookies are sent automatically (withCredentials).
 * – A response interceptor catches 401s and redirects
 *   unauthenticated users back to the login page.
 */

import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ---- Response Interceptor ----
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // On 401, redirect to login unless already there
    if (error.response && error.response.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/forgot-password') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
