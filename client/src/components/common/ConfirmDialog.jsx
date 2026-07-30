/**
 * ConfirmDialog
 * -------------------------------------------------
 * Confirmation prompt built on top of Modal.
 *
 * Props:
 *   isOpen      – controls visibility
 *   onClose     – cancel handler
 *   onConfirm   – confirm handler
 *   title       – dialog heading
 *   message     – body text
 *   confirmText – label for confirm button (default "Confirm")
 *   variant     – 'danger' | 'warning'
 */

import Modal from './Modal';
import { HiExclamationTriangle } from 'react-icons/hi2';

const variantStyles = {
  danger: {
    iconBg: 'bg-red-100 dark:bg-red-900/30',
    iconColor: 'text-red-600 dark:text-red-400',
    button: 'bg-red-600 hover:bg-red-700 active:bg-red-800 text-white',
  },
  warning: {
    iconBg: 'bg-amber-100 dark:bg-amber-900/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
    button: 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white',
  },
};

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Confirm',
  variant = 'danger',
}) {
  const v = variantStyles[variant];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className="flex flex-col items-center text-center py-2">
        {/* Warning icon */}
        <div className={`flex items-center justify-center h-14 w-14 rounded-full mb-4 ${v.iconBg}`}>
          <HiExclamationTriangle className={`h-7 w-7 ${v.iconColor}`} />
        </div>

        {/* Message */}
        <p className="text-surface-600 dark:text-surface-400 text-sm leading-relaxed mb-6">
          {message}
        </p>

        {/* Actions */}
        <div className="flex gap-3 w-full">
          <button
            onClick={onClose}
            className="btn-outline flex-1"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`btn flex-1 shadow-sm hover:shadow-md transition-all ${v.button}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
