/**
 * DataTable
 * -------------------------------------------------
 * Feature-rich table with loading skeletons, pagination,
 * hover rows, and responsive horizontal scroll.
 *
 * Props:
 *   columns      – [{ key, label, render? }]
 *   data         – array of row objects
 *   loading      – boolean
 *   pagination   – { page, totalPages, total }
 *   onPageChange – (newPage) => void
 *   emptyMessage – custom empty text
 *   onRowClick   – optional (row) => void
 */

import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import EmptyState from './EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  pagination,
  onPageChange,
  emptyMessage = 'No records found',
  onRowClick,
}) {
  /* ---- Skeleton Rows ---- */
  if (loading) {
    return (
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-surface-200 dark:border-surface-700">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider
                               text-surface-500 dark:text-surface-400
                               bg-surface-50 dark:bg-surface-800/50"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }).map((_, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="border-b border-surface-100 dark:border-surface-700/50"
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-5 py-4">
                      <div className="h-4 w-3/4 rounded skeleton" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ---- Empty State ---- */
  if (!data || data.length === 0) {
    return (
      <div className="card">
        <EmptyState title={emptyMessage} />
      </div>
    );
  }

  /* ---- Table ---- */
  const { page = 1, totalPages = 1, total = 0 } = pagination || {};
  const perPage = data.length;
  const startItem = (page - 1) * perPage + 1;
  const endItem = Math.min(page * perPage, total || data.length);

  /** Generate an array of page numbers to show */
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  };

  return (
    <div className="card overflow-hidden animate-fade-in">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          {/* Header */}
          <thead>
            <tr className="border-b border-surface-200 dark:border-surface-700">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider
                             text-surface-500 dark:text-surface-400
                             bg-surface-50 dark:bg-surface-800/50"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          {/* Body */}
          <tbody className="divide-y divide-surface-100 dark:divide-surface-700/50">
            {data.map((row, rowIdx) => (
              <tr
                key={row._id || row.id || rowIdx}
                onClick={() => onRowClick?.(row)}
                className={`transition-colors
                  ${onRowClick ? 'cursor-pointer' : ''}
                  hover:bg-surface-50 dark:hover:bg-surface-700/30
                  ${rowIdx % 2 === 0 ? '' : 'bg-surface-25 dark:bg-surface-800/30'}`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className="px-5 py-4 text-sm text-surface-700 dark:text-surface-300"
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3
                        px-5 py-3.5 border-t border-surface-200 dark:border-surface-700
                        bg-surface-50/50 dark:bg-surface-800/30">
          {/* Info text */}
          <p className="text-xs text-surface-500 dark:text-surface-400">
            Showing <span className="font-semibold">{startItem}</span> to{' '}
            <span className="font-semibold">{endItem}</span> of{' '}
            <span className="font-semibold">{total || data.length}</span> results
          </p>

          {/* Page controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange?.(page - 1)}
              disabled={page <= 1}
              className="p-2 rounded-lg text-surface-500 hover:bg-surface-100
                         dark:hover:bg-surface-700 disabled:opacity-40
                         disabled:cursor-not-allowed transition-colors"
            >
              <FiChevronLeft className="h-4 w-4" />
            </button>

            {getPageNumbers().map((num) => (
              <button
                key={num}
                onClick={() => onPageChange?.(num)}
                className={`h-8 w-8 rounded-lg text-sm font-medium transition-colors
                  ${num === page
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-700'
                  }`}
              >
                {num}
              </button>
            ))}

            <button
              onClick={() => onPageChange?.(page + 1)}
              disabled={page >= totalPages}
              className="p-2 rounded-lg text-surface-500 hover:bg-surface-100
                         dark:hover:bg-surface-700 disabled:opacity-40
                         disabled:cursor-not-allowed transition-colors"
            >
              <FiChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
