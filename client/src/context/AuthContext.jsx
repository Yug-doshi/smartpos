/**
 * Auth Context
 * -------------------------------------------------
 * Manages user authentication state globally.
 * – On mount, calls GET /api/auth/me to restore a
 *   session from the HTTP-only cookie.
 * – Provides login / logout helpers.
 * – Exposes user, isAuthenticated, and loading.
 */

import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data } = await authService.getMe();
        setUser(data.data || data.user || data);
      } catch {
        // 401 is expected when not logged in – ignore silently
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  /**
   * Log the user in.
   * @returns {object} response data from the server
   */
  const login = async (email, password) => {
    const { data } = await authService.login(email, password);
    setUser(data.data || data.user || data);
    return data;
  };

  /** Log out and clear local state */
  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Even if the server call fails, clear local state
    }
    setUser(null);
  };

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Convenience hook – throws if used outside the provider */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

export default AuthContext;
