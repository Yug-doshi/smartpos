/**
 * Dashboard Page
 * -------------------------------------------------
 * Overview page with KPI stats cards, sales chart,
 * and quick-action cards.
 */

import { useState, useEffect } from 'react';
import {
  FiDollarSign,
  FiShoppingCart,
  FiPackage,
  FiUsers,
  FiTrendingUp,
  FiAlertTriangle,
} from 'react-icons/fi';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import PageHeader from '../../components/common/PageHeader';
import StatsCard from '../../components/common/StatsCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import dashboardService from '../../services/dashboardService';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import toast from 'react-hot-toast';

// Register Chart.js modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Dashboard() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await dashboardService.getDashboardStats();
        setStats(data.data || data);
      } catch {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  // Chart colours based on theme
  const isDark = theme === 'dark';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(148, 163, 184, 0.2)';
  const textColor = isDark ? '#94a3b8' : '#64748b';

  /** Weekly sales chart data */
  const salesChartData = {
    labels: stats?.weeklySales?.labels || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Sales',
        data: stats?.weeklySales?.data || [0, 0, 0, 0, 0, 0, 0],
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#6366f1',
        pointBorderColor: isDark ? '#1e293b' : '#ffffff',
        pointBorderWidth: 2,
      },
    ],
  };

  /** Top products chart data */
  const topProductsData = {
    labels: stats?.topProducts?.map((p) => p.name) || ['Product A', 'Product B', 'Product C', 'Product D', 'Product E'],
    datasets: [
      {
        label: 'Units Sold',
        data: stats?.topProducts?.map((p) => p.sold) || [0, 0, 0, 0, 0],
        backgroundColor: [
          'rgba(99, 102, 241, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(14, 165, 233, 0.8)',
        ],
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#1e293b' : '#ffffff',
        titleColor: isDark ? '#f1f5f9' : '#0f172a',
        bodyColor: isDark ? '#cbd5e1' : '#475569',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: textColor, font: { size: 12 } },
      },
      y: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { size: 12 } },
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={`Good ${getGreeting()}, ${user?.name?.split(' ')[0] || 'there'}!`}
        subtitle="Here's what's happening with your store today."
      />

      {/* ---- Stats Cards ---- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        <StatsCard
          title="Today's Sales"
          value={stats ? `₹${(stats.todaySales || 0).toLocaleString()}` : '—'}
          icon={FiDollarSign}
          trend={stats?.salesTrend}
          trendUp={stats?.salesTrend >= 0}
          color="primary"
          loading={loading}
        />
        <StatsCard
          title="Total Orders"
          value={stats ? (stats.totalOrders || 0).toLocaleString() : '—'}
          icon={FiShoppingCart}
          trend={stats?.ordersTrend}
          trendUp={stats?.ordersTrend >= 0}
          color="accent"
          loading={loading}
        />
        <StatsCard
          title="Products"
          value={stats ? (stats.totalProducts || 0).toLocaleString() : '—'}
          icon={FiPackage}
          color="warning"
          loading={loading}
        />
        <StatsCard
          title="Customers"
          value={stats ? (stats.totalCustomers || 0).toLocaleString() : '—'}
          icon={FiUsers}
          trend={stats?.customersTrend}
          trendUp={stats?.customersTrend >= 0}
          color="danger"
          loading={loading}
        />
      </div>

      {/* ---- Charts Row ---- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        {/* Sales Trend */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-surface-900 dark:text-white">
                Sales Overview
              </h3>
              <p className="text-sm text-surface-500 dark:text-surface-400">
                Last 7 days
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-accent-600 dark:text-accent-400 font-medium">
              <FiTrendingUp className="h-4 w-4" />
              Revenue
            </div>
          </div>
          <div className="h-72">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <LoadingSpinner size="sm" />
              </div>
            ) : (
              <Line data={salesChartData} options={chartOptions} />
            )}
          </div>
        </div>

        {/* Top Products */}
        <div className="card p-6">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-surface-900 dark:text-white">
              Top Products
            </h3>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Best sellers this week
            </p>
          </div>
          <div className="h-72">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <LoadingSpinner size="sm" />
              </div>
            ) : (
              <Bar data={topProductsData} options={{
                ...chartOptions,
                indexAxis: 'y',
                scales: {
                  ...chartOptions.scales,
                  x: {
                    ...chartOptions.scales.x,
                    grid: { color: gridColor },
                  },
                  y: {
                    ...chartOptions.scales.y,
                    grid: { display: false },
                  },
                },
              }} />
            )}
          </div>
        </div>
      </div>

      {/* ---- Low Stock Alert ---- */}
      {stats?.lowStockItems && stats.lowStockItems.length > 0 && (
        <div className="card p-6 border-l-4 border-l-amber-500">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg
                            bg-amber-100 dark:bg-amber-900/30">
              <FiAlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-surface-900 dark:text-white">
                Low Stock Alert
              </h3>
              <p className="text-sm text-surface-500 dark:text-surface-400">
                {stats.lowStockItems.length} items need restocking
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.lowStockItems.slice(0, 6).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-lg
                           bg-surface-50 dark:bg-surface-800/50"
              >
                <span className="text-sm font-medium text-surface-700 dark:text-surface-300 truncate">
                  {item.name}
                </span>
                <span className="text-sm font-bold text-amber-600 dark:text-amber-400 flex-shrink-0 ml-2">
                  {item.stock} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Returns a time-of-day greeting */
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}
