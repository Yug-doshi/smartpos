/**
 * StatsCard
 * -------------------------------------------------
 * Dashboard KPI card with icon, value, trend indicator,
 * and skeleton loading state.
 *
 * Props:
 *   title    – e.g. "Total Sales"
 *   value    – formatted display string
 *   icon     – React icon component
 *   trend    – percentage number (e.g. 12.5)
 *   trendUp  – boolean, true = positive
 *   color    – 'primary' | 'accent' | 'warning' | 'danger'
 *   loading  – show skeleton placeholder
 */

import { FiTrendingUp, FiTrendingDown } from 'react-icons/fi';

const colorMap = {
  primary: {
    iconBg: 'bg-primary-100 dark:bg-primary-900/40',
    iconText: 'text-primary-600 dark:text-primary-400',
    gradient: 'from-primary-500/5 to-transparent',
  },
  accent: {
    iconBg: 'bg-accent-100 dark:bg-accent-900/40',
    iconText: 'text-accent-600 dark:text-accent-400',
    gradient: 'from-accent-500/5 to-transparent',
  },
  warning: {
    iconBg: 'bg-amber-100 dark:bg-amber-900/40',
    iconText: 'text-amber-600 dark:text-amber-400',
    gradient: 'from-amber-500/5 to-transparent',
  },
  danger: {
    iconBg: 'bg-red-100 dark:bg-red-900/40',
    iconText: 'text-red-600 dark:text-red-400',
    gradient: 'from-red-500/5 to-transparent',
  },
};

export default function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  trendUp,
  color = 'primary',
  loading = false,
}) {
  const c = colorMap[color];

  /* ---- Skeleton State ---- */
  if (loading) {
    return (
      <div className="card p-6 animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="h-12 w-12 rounded-xl skeleton" />
          <div className="h-5 w-16 rounded skeleton" />
        </div>
        <div className="h-8 w-28 rounded skeleton mb-2" />
        <div className="h-4 w-20 rounded skeleton" />
      </div>
    );
  }

  return (
    <div
      className={`card-hover p-6 bg-gradient-to-br ${c.gradient}
                  relative overflow-hidden group cursor-default`}
    >
      {/* Decorative circle in background */}
      <div
        className="absolute -top-6 -right-6 h-24 w-24 rounded-full opacity-[0.07]
                    bg-current pointer-events-none"
        style={{ color: 'var(--tw-gradient-from)' }}
      />

      {/* Top row: icon + trend */}
      <div className="flex items-center justify-between mb-4">
        <div className={`flex items-center justify-center h-12 w-12 rounded-xl ${c.iconBg}`}>
          {Icon && <Icon className={`h-6 w-6 ${c.iconText}`} />}
        </div>

        {trend !== undefined && trend !== null && (
          <div
            className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full
                        ${trendUp
                          ? 'text-accent-700 bg-accent-50 dark:text-accent-400 dark:bg-accent-900/30'
                          : 'text-red-700 bg-red-50 dark:text-red-400 dark:bg-red-900/30'
                        }`}
          >
            {trendUp ? (
              <FiTrendingUp className="h-3.5 w-3.5" />
            ) : (
              <FiTrendingDown className="h-3.5 w-3.5" />
            )}
            {Math.abs(trend)}%
          </div>
        )}
      </div>

      {/* Value */}
      <p className="text-2xl font-bold text-surface-900 dark:text-white mb-1
                    group-hover:translate-x-0.5 transition-transform duration-200">
        {value}
      </p>

      {/* Title */}
      <p className="text-sm text-surface-500 dark:text-surface-400">{title}</p>
    </div>
  );
}
