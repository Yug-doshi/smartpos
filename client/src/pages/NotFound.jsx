/**
 * Not Found Page (404)
 * -------------------------------------------------
 */

import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="text-center animate-fade-in max-w-md">
        {/* Big 404 */}
        <h1 className="text-8xl font-extrabold text-primary-500/20 dark:text-primary-400/10 mb-2">
          404
        </h1>
        <h2 className="text-2xl font-bold text-surface-900 dark:text-white mb-3">
          Page Not Found
        </h2>
        <p className="text-surface-500 dark:text-surface-400 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link to="/" className="btn-primary">
          <FiHome className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
