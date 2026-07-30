/**
 * LoadingSpinner
 * -------------------------------------------------
 * Animated loading indicator with optional full-screen overlay.
 *
 * Props:
 *   fullScreen – renders over the entire viewport
 *   size       – 'sm' | 'md' | 'lg' (default 'md')
 */

const sizeMap = {
  sm: 'h-6 w-6',
  md: 'h-10 w-10',
  lg: 'h-16 w-16',
};

export default function LoadingSpinner({ fullScreen = false, size = 'md' }) {
  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      {/* Rotating ring */}
      <div
        className={`${sizeMap[size]} rounded-full border-[3px] border-surface-200 dark:border-surface-700
                     border-t-primary-500 animate-spin`}
      />
      {/* Pulsing dot underneath for visual interest */}
      <div className="flex gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-primary-400 animate-pulse-soft" />
        <span className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-pulse-soft animate-delay-200" />
        <span className="h-1.5 w-1.5 rounded-full bg-primary-600 animate-pulse-soft animate-delay-400" />
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center
                      bg-white/80 dark:bg-surface-950/80 backdrop-blur-sm">
        {spinner}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-12">
      {spinner}
    </div>
  );
}
