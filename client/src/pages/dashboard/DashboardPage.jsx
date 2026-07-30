import { useEffect, useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import {
  FiAlertTriangle,
  FiBox,
  FiDollarSign,
  FiShoppingBag,
  FiUsers,
} from 'react-icons/fi';
import toast from 'react-hot-toast';

import '../../lib/chartSetup';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';
import StatsCard from '../../components/common/StatsCard';
import { useAuth } from '../../context/AuthContext';
import dashboardService from '../../services/dashboardService';
import { formatCurrency, formatDateTime, formatNumber, getStatusVariant } from '../../lib/formatters';

const getRecentDays = () => {
  const labels = [];
  const today = new Date();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    labels.push({
      key: date.toISOString().split('T')[0],
      label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
    });
  }

  return labels;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await dashboardService.getDashboardStats();
        setDashboard(response.data?.data || {});
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load dashboard.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const salesSeries = useMemo(() => {
    const dailyMap = new Map(
      (dashboard?.salesLast7Days || []).map((entry) => [entry._id, entry])
    );

    return getRecentDays().map((day) => ({
      label: day.label,
      revenue: dailyMap.get(day.key)?.revenue || 0,
      orders: dailyMap.get(day.key)?.sales || 0,
    }));
  }, [dashboard]);

  const salesChartData = {
    labels: salesSeries.map((entry) => entry.label),
    datasets: [
      {
        label: 'Revenue',
        data: salesSeries.map((entry) => entry.revenue),
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.12)',
        fill: true,
        tension: 0.35,
      },
    ],
  };

  const topProductsData = {
    labels: (dashboard?.topSellingProducts || []).map((entry) => entry.productName),
    datasets: [
      {
        label: 'Units Sold',
        data: (dashboard?.topSellingProducts || []).map((entry) => entry.totalQuantity),
        backgroundColor: ['#4f46e5', '#10b981', '#f59e0b', '#0ea5e9', '#ef4444'],
        borderRadius: 10,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#94a3b8' },
      },
      y: {
        grid: { color: 'rgba(148, 163, 184, 0.18)' },
        ticks: { color: '#94a3b8' },
      },
    },
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'team'}`}
        subtitle="Track the health of your store across sales, products, customers, and stock movement."
      />

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          color="primary"
          icon={FiDollarSign}
          title="Today's Revenue"
          value={formatCurrency(dashboard?.todaySales?.revenue)}
        />
        <StatsCard
          color="accent"
          icon={FiShoppingBag}
          title="Today's Orders"
          value={formatNumber(dashboard?.todaySales?.count)}
        />
        <StatsCard
          color="warning"
          icon={FiBox}
          title="Products"
          value={formatNumber(dashboard?.totalProducts)}
        />
        <StatsCard
          color="danger"
          icon={FiUsers}
          title="Customers"
          value={formatNumber(dashboard?.totalCustomers)}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="card p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
                Sales trend
              </h2>
              <p className="text-sm text-surface-500 dark:text-surface-400">
                Last 7 days of completed billing activity
              </p>
            </div>
            <div className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700 dark:bg-primary-900/20 dark:text-primary-300">
              Month revenue {formatCurrency(dashboard?.monthRevenue)}
            </div>
          </div>
          <div className="h-72">
            <Line data={salesChartData} options={chartOptions} />
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
              Top products
            </h2>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Best-selling items by quantity
            </p>
          </div>
          <div className="h-72">
            <Bar
              data={topProductsData}
              options={{
                ...chartOptions,
                indexAxis: 'y',
                scales: {
                  ...chartOptions.scales,
                  y: {
                    ...chartOptions.scales.y,
                    grid: { display: false },
                  },
                },
              }}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="card overflow-hidden">
          <div className="border-b border-surface-200 px-6 py-4 dark:border-surface-700">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
              Recent transactions
            </h2>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Latest invoices across the store
            </p>
          </div>

          <div className="divide-y divide-surface-200 dark:divide-surface-700">
            {(dashboard?.recentTransactions || []).slice(0, 7).map((sale) => (
              <div
                key={sale._id}
                className="grid gap-3 px-6 py-4 md:grid-cols-[1.1fr_1fr_auto_auto]"
              >
                <div>
                  <p className="font-medium text-surface-900 dark:text-white">
                    {sale.invoiceNumber}
                  </p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    {sale.customer?.name || 'Walk-in customer'}
                  </p>
                </div>
                <div className="text-sm text-surface-500 dark:text-surface-400">
                  <p>{formatDateTime(sale.createdAt)}</p>
                  <p>Cashier: {sale.cashier?.name || 'System'}</p>
                </div>
                <div className="self-center text-sm font-semibold text-surface-900 dark:text-white">
                  {formatCurrency(sale.grandTotal)}
                </div>
                <div className="self-center">
                  <Badge variant={getStatusVariant(sale.status)}>{sale.status}</Badge>
                </div>
              </div>
            ))}

            {(!dashboard?.recentTransactions || dashboard.recentTransactions.length === 0) && (
              <div className="px-6 py-12 text-center text-sm text-surface-500 dark:text-surface-400">
                No transactions available yet.
              </div>
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300">
              <FiAlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
                Low stock alerts
              </h2>
              <p className="text-sm text-surface-500 dark:text-surface-400">
                Reorder products before counters run out
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {(dashboard?.lowStockProducts || []).slice(0, 6).map((product) => (
              <div
                key={product._id}
                className="rounded-2xl border border-surface-200 p-4 dark:border-surface-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-surface-900 dark:text-white">
                      {product.name}
                    </p>
                    <p className="text-sm text-surface-500 dark:text-surface-400">
                      {product.category?.name || 'Uncategorized'}
                    </p>
                  </div>
                  <Badge variant="warning">Threshold {product.lowStockThreshold}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-surface-500 dark:text-surface-400">Current stock</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-300">
                    {formatNumber(product.stock)}
                  </span>
                </div>
              </div>
            ))}

            {(!dashboard?.lowStockProducts || dashboard.lowStockProducts.length === 0) && (
              <div className="rounded-2xl border border-dashed border-surface-300 p-4 text-sm text-surface-500 dark:border-surface-700 dark:text-surface-400">
                No low-stock products right now.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
