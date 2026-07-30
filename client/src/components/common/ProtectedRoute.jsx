/**
 * ProtectedRoute
 * -------------------------------------------------
 * Route guard that checks authentication and role-based
 * access before rendering child routes via <Outlet />.
 *
 * Props:
 *   roles – array of role strings allowed to access this route
 *           (if omitted, any authenticated user is allowed)
 */

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';
import { FiShieldOff } from 'react-icons/fi';

export default function ProtectedRoute({ roles }) {
  const { user, isAuthenticated, loading } = useAuth();

  /* ---- Loading ---- */
  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  /* ---- Not authenticated ---- */
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  /* ---- Role check ---- */
  if (roles && roles.length > 0 && !roles.includes(user?.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950 p-4">
        <div className="text-center animate-fade-in max-w-md">
          {/* 403 icon */}
          <div className="flex items-center justify-center h-20 w-20 rounded-2xl
                          bg-red-100 dark:bg-red-900/30 mx-auto mb-6">
            <FiShieldOff className="h-10 w-10 text-red-500 dark:text-red-400" />
          </div>

          {/* Heading */}
          <h1 className="text-4xl font-extrabold text-surface-900 dark:text-white mb-2">
            403
          </h1>
          <h2 className="text-xl font-semibold text-surface-800 dark:text-surface-200 mb-3">
            Access Denied
          </h2>
          <p className="text-surface-500 dark:text-surface-400 mb-8">
            You don't have permission to access this page. Contact your administrator
            if you believe this is a mistake.
          </p>

          {/* Go back */}
          <a
            href="/"
            className="btn-primary"
          >
            Go to Dashboard
          </a>
        </div>
      </div>
    );
  }

  /* ---- Authorized ---- */
  return <Outlet />;
}
