/**
 * EmptyState
 * -------------------------------------------------
 * Placeholder UI for lists / tables with no data.
 *
 * Props:
 *   icon         – React icon component
 *   title        – heading text
 *   description  – subtext
 *   actionLabel  – optional button label
 *   onAction     – optional button click handler
 */

import { FiInbox } from 'react-icons/fi';

export default function EmptyState({
  icon: Icon = FiInbox,
  title = 'No data found',
  description = 'There are no records to display.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center animate-fade-in">
      {/* Large faded icon */}
      <div className="flex items-center justify-center h-20 w-20 rounded-2xl
                      bg-surface-100 dark:bg-surface-800 mb-6">
        <Icon className="h-10 w-10 text-surface-400 dark:text-surface-500" />
      </div>

      {/* Title */}
      <h3 className="text-lg font-semibold text-surface-800 dark:text-surface-200 mb-2">
        {title}
      </h3>

      {/* Description */}
      <p className="text-sm text-surface-500 dark:text-surface-400 max-w-sm mb-6">
        {description}
      </p>

      {/* Optional action */}
      {actionLabel && onAction && (
        <button onClick={onAction} className="btn-primary">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
