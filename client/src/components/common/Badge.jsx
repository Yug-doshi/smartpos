/**
 * Badge
 * -------------------------------------------------
 * Colourful pill badge for status indicators, tags, etc.
 *
 * Props:
 *   children – badge text
 *   variant  – 'success' | 'warning' | 'danger' | 'info' | 'default'
 *   size     – 'sm' | 'md'
 */

const variantStyles = {
  success:
    'bg-accent-50 text-accent-700 ring-accent-600/20 dark:bg-accent-900/30 dark:text-accent-400 dark:ring-accent-400/20',
  warning:
    'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-900/30 dark:text-amber-400 dark:ring-amber-400/20',
  danger:
    'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/30 dark:text-red-400 dark:ring-red-400/20',
  info:
    'bg-primary-50 text-primary-700 ring-primary-600/20 dark:bg-primary-900/30 dark:text-primary-400 dark:ring-primary-400/20',
  default:
    'bg-surface-100 text-surface-600 ring-surface-500/20 dark:bg-surface-700 dark:text-surface-300 dark:ring-surface-400/20',
};

const sizeStyles = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
};

export default function Badge({ children, variant = 'default', size = 'sm' }) {
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full ring-1 ring-inset
                  ${variantStyles[variant]} ${sizeStyles[size]}`}
    >
      {children}
    </span>
  );
}
