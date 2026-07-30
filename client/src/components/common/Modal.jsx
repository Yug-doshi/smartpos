/**
 * Modal
 * -------------------------------------------------
 * Reusable modal dialog with backdrop blur, keyboard
 * dismiss, click-outside-to-close, and scale-in animation.
 *
 * Props:
 *   isOpen   – controls visibility
 *   onClose  – called when the modal should close
 *   title    – header text
 *   children – body content
 *   size     – 'sm' | 'md' | 'lg' | 'xl'
 *   footer   – optional footer content (React node)
 */

import { useEffect, useCallback } from 'react';
import { FiX } from 'react-icons/fi';

const sizeMap = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  footer,
}) {
  // Close on Escape
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        className={`relative w-full ${sizeMap[size]} bg-white dark:bg-surface-800
                     rounded-2xl shadow-2xl animate-scale-in
                     border border-surface-200 dark:border-surface-700
                     flex flex-col max-h-[90vh]`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4
                        border-b border-surface-200 dark:border-surface-700">
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-surface-400 hover:text-surface-600
                       dark:hover:text-surface-300 hover:bg-surface-100
                       dark:hover:bg-surface-700 transition-colors"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {children}
        </div>

        {/* Footer (optional) */}
        {footer && (
          <div className="px-6 py-4 border-t border-surface-200 dark:border-surface-700
                          flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
