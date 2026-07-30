/**
 * PageHeader
 * -------------------------------------------------
 * Standard page header with breadcrumbs, title, subtitle,
 * and a slot for action buttons on the right.
 *
 * Props:
 *   title       – page heading
 *   subtitle    – optional subtitle text
 *   children    – action buttons (rendered on the right)
 *   breadcrumbs – optional array of { label, path }
 */

import { Link } from 'react-router-dom';
import { FiChevronRight } from 'react-icons/fi';

export default function PageHeader({ title, subtitle, children, breadcrumbs }) {
  return (
    <div className="mb-6 animate-fade-in">
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="flex items-center gap-1 text-sm text-surface-500 dark:text-surface-400 mb-2">
          {breadcrumbs.map((crumb, index) => (
            <span key={index} className="flex items-center gap-1">
              {index > 0 && <FiChevronRight className="h-3.5 w-3.5" />}
              {crumb.path ? (
                <Link
                  to={crumb.path}
                  className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-surface-700 dark:text-surface-300 font-medium">
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      )}

      {/* Title row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
              {subtitle}
            </p>
          )}
        </div>

        {/* Action buttons slot */}
        {children && (
          <div className="flex items-center gap-3 flex-shrink-0">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
