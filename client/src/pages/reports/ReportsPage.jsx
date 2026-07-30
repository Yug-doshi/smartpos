import { useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { FiDownload, FiFileText, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';

import '../../lib/chartSetup';
import PageHeader from '../../components/common/PageHeader';
import reportService from '../../services/reportService';
import { REPORT_GROUP_OPTIONS } from '../../lib/constants';
import { downloadBlob } from '../../lib/downloadFile';
import { formatCurrency, formatNumber } from '../../lib/formatters';

const getDefaultStartDate = () => {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return date.toISOString().slice(0, 10);
};

export default function ReportsPage() {
  const [filters, setFilters] = useState({
    startDate: getDefaultStartDate(),
    endDate: new Date().toISOString().slice(0, 10),
    groupBy: 'daily',
  });
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState({
    sales: null,
    gst: null,
    profit: null,
    expenses: null,
  });

  const loadReports = async () => {
    try {
      setLoading(true);
      const [sales, gst, profit, expenses] = await Promise.all([
        reportService.getSalesReport(filters),
        reportService.getGstReport(filters),
        reportService.getProfitReport(filters),
        reportService.getExpenseReport(filters),
      ]);

      setReports({
        sales: sales.data?.data || null,
        gst: gst.data?.data || null,
        profit: profit.data?.data || null,
        expenses: expenses.data?.data || null,
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const salesChartData = useMemo(() => {
    const data = reports.sales?.salesData || [];
    return {
      labels: data.map((item) => item._id),
      datasets: [
        {
          label: 'Revenue',
          data: data.map((item) => item.totalRevenue),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.14)',
          fill: true,
          tension: 0.35,
        },
      ],
    };
  }, [reports.sales]);

  const paymentBreakdownData = useMemo(() => {
    const data = reports.sales?.paymentBreakdown || [];
    return {
      labels: data.map((item) => item._id?.toUpperCase()),
      datasets: [
        {
          data: data.map((item) => item.total),
          backgroundColor: ['#4f46e5', '#10b981', '#f59e0b'],
        },
      ],
    };
  }, [reports.sales]);

  const expenseBreakdownData = useMemo(() => {
    const data = reports.expenses?.breakdown || [];
    return {
      labels: data.map((item) => item._id),
      datasets: [
        {
          label: 'Expense amount',
          data: data.map((item) => item.total),
          backgroundColor: '#10b981',
          borderRadius: 10,
        },
      ],
    };
  }, [reports.expenses]);

  const downloadReport = async (type) => {
    try {
      const response =
        type === 'pdf'
          ? await reportService.exportPDF(filters)
          : await reportService.exportExcel(filters);

      downloadBlob(response.data, `smart-pos-report.${type === 'pdf' ? 'pdf' : 'xlsx'}`);
      toast.success(`Report exported as ${type.toUpperCase()}.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to export report.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Generate finance-ready views of sales, GST, expenses, and profitability for the selected period."
      >
        <button className="btn-outline" onClick={() => downloadReport('pdf')} type="button">
          <FiFileText className="h-4 w-4" />
          Export PDF
        </button>
        <button className="btn-outline" onClick={() => downloadReport('excel')} type="button">
          <FiDownload className="h-4 w-4" />
          Export Excel
        </button>
        <button className="btn-primary" onClick={loadReports} type="button">
          <FiRefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </PageHeader>

      <section className="card p-4">
        <div className="grid gap-4 lg:grid-cols-4">
          <input
            className="input"
            type="date"
            value={filters.startDate}
            onChange={(event) =>
              setFilters((current) => ({ ...current, startDate: event.target.value }))
            }
          />
          <input
            className="input"
            type="date"
            value={filters.endDate}
            onChange={(event) =>
              setFilters((current) => ({ ...current, endDate: event.target.value }))
            }
          />
          <select
            className="input"
            value={filters.groupBy}
            onChange={(event) =>
              setFilters((current) => ({ ...current, groupBy: event.target.value }))
            }
          >
            {REPORT_GROUP_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button className="btn-primary" onClick={loadReports} type="button">
            Apply filters
          </button>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="card p-6">
          <p className="text-sm text-surface-500 dark:text-surface-400">Revenue</p>
          <p className="mt-2 text-2xl font-semibold text-surface-900 dark:text-white">
            {formatCurrency(reports.profit?.revenue)}
          </p>
        </div>
        <div className="card p-6">
          <p className="text-sm text-surface-500 dark:text-surface-400">Net profit</p>
          <p className="mt-2 text-2xl font-semibold text-surface-900 dark:text-white">
            {formatCurrency(reports.profit?.netProfit)}
          </p>
        </div>
        <div className="card p-6">
          <p className="text-sm text-surface-500 dark:text-surface-400">GST collected</p>
          <p className="mt-2 text-2xl font-semibold text-surface-900 dark:text-white">
            {formatCurrency(reports.gst?.totalGstCollected)}
          </p>
        </div>
        <div className="card p-6">
          <p className="text-sm text-surface-500 dark:text-surface-400">Expenses</p>
          <p className="mt-2 text-2xl font-semibold text-surface-900 dark:text-white">
            {formatCurrency(reports.expenses?.grandTotal)}
          </p>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="card p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
              Sales trend
            </h2>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Revenue plotted over the selected reporting cadence
            </p>
          </div>
          <div className="h-72">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-surface-500 dark:text-surface-400">
                Loading report...
              </div>
            ) : (
              <Line
                data={salesChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                }}
              />
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
              Payment mix
            </h2>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Breakdown of tender types
            </p>
          </div>
          <div className="h-72">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-surface-500 dark:text-surface-400">
                Loading report...
              </div>
            ) : (
              <Doughnut
                data={paymentBreakdownData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom' } },
                }}
              />
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.7fr_1.3fr]">
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Profit snapshot</h2>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-surface-500 dark:text-surface-400">COGS</span>
              <span className="font-medium text-surface-900 dark:text-white">
                {formatCurrency(reports.profit?.costOfGoods)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-surface-500 dark:text-surface-400">Gross profit</span>
              <span className="font-medium text-surface-900 dark:text-white">
                {formatCurrency(reports.profit?.grossProfit)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-surface-500 dark:text-surface-400">Profit margin</span>
              <span className="font-medium text-surface-900 dark:text-white">
                {formatNumber(reports.profit?.profitMargin)}%
              </span>
            </div>
          </div>

          <div className="mt-6 rounded-3xl bg-surface-50 p-5 dark:bg-surface-800/60">
            <h3 className="font-medium text-surface-900 dark:text-white">GST summary</h3>
            <div className="mt-3 space-y-3 text-sm">
              {(reports.gst?.breakdown || []).map((row) => (
                <div key={row._id} className="flex items-center justify-between">
                  <span className="text-surface-500 dark:text-surface-400">{row._id}% slab</span>
                  <span className="font-medium text-surface-900 dark:text-white">
                    {formatCurrency(row.gstCollected)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
              Expense category spread
            </h2>
            <p className="text-sm text-surface-500 dark:text-surface-400">
              Expense totals by category for the selected period
            </p>
          </div>
          <div className="h-80">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-surface-500 dark:text-surface-400">
                Loading report...
              </div>
            ) : (
              <Bar
                data={expenseBreakdownData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                }}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
