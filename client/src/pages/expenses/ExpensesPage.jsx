import { useEffect, useState } from 'react';
import { FiDollarSign, FiEdit2, FiPieChart, FiPlus, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import expenseService from '../../services/expenseService';
import { EXPENSE_CATEGORY_OPTIONS } from '../../lib/constants';
import { formatCurrency, formatDate, formatNumber } from '../../lib/formatters';

const emptyExpense = {
  title: '',
  amount: '',
  category: 'other',
  date: '',
  description: '',
};

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [form, setForm] = useState(emptyExpense);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const [expenseResponse, statsResponse] = await Promise.all([
        expenseService.getExpenses({
          page,
          limit: 8,
          category: categoryFilter || undefined,
        }),
        expenseService.getExpenseStats({ year: new Date().getFullYear() }),
      ]);

      setExpenses(expenseResponse.data?.data || []);
      setTotalPages(expenseResponse.data?.totalPages || 1);
      setTotal(expenseResponse.data?.total || 0);
      setStats(statsResponse.data?.data || null);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load expenses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [page, categoryFilter]);

  const openCreateModal = () => {
    setEditingExpense(null);
    setForm(emptyExpense);
    setModalOpen(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setForm({
      title: expense.title || '',
      amount: expense.amount ?? '',
      category: expense.category || 'other',
      date: expense.date ? expense.date.slice(0, 10) : '',
      description: expense.description || '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingExpense(null);
    setForm(emptyExpense);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title || !form.amount || !form.category) {
      toast.error('Title, amount, and category are required.');
      return;
    }

    const payload = {
      title: form.title,
      amount: Number(form.amount),
      category: form.category,
      date: form.date || undefined,
      description: form.description,
    };

    try {
      if (editingExpense) {
        await expenseService.updateExpense(editingExpense._id, payload);
        toast.success('Expense updated.');
      } else {
        await expenseService.createExpense(payload);
        toast.success('Expense created.');
      }
      closeModal();
      fetchExpenses();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save expense.');
    }
  };

  const handleDelete = async (expense) => {
    if (!window.confirm(`Delete ${expense.title}?`)) return;

    try {
      await expenseService.deleteExpense(expense._id);
      toast.success('Expense deleted.');
      fetchExpenses();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete expense.');
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Expense',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-900 dark:text-white">{row.title}</p>
          <p className="text-xs text-surface-500 dark:text-surface-400">{row.category}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (row) => formatCurrency(row.amount),
    },
    {
      key: 'date',
      label: 'Date',
      render: (row) => formatDate(row.date),
    },
    {
      key: 'createdBy',
      label: 'Created by',
      render: (row) => row.createdBy?.name || '--',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button className="btn-outline px-3 py-2" onClick={() => openEditModal(row)} type="button">
            <FiEdit2 className="h-4 w-4" />
          </button>
          <button className="btn-danger px-3 py-2" onClick={() => handleDelete(row)} type="button">
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        subtitle="Record operational spending with categories that feed finance reports and AI analysis."
      >
        <button className="btn-primary" onClick={openCreateModal} type="button">
          <FiPlus className="h-4 w-4" />
          Add expense
        </button>
      </PageHeader>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="card p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300">
              <FiDollarSign className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-surface-500 dark:text-surface-400">Annual spend</p>
              <p className="text-2xl font-semibold text-surface-900 dark:text-white">
                {formatCurrency(stats?.grandTotal)}
              </p>
            </div>
          </div>
        </div>
        <div className="card p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-50 text-accent-600 dark:bg-accent-900/20 dark:text-accent-300">
              <FiPieChart className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-surface-500 dark:text-surface-400">Expense categories</p>
              <p className="text-2xl font-semibold text-surface-900 dark:text-white">
                {formatNumber(stats?.categoryTotals?.length || 0)}
              </p>
            </div>
          </div>
        </div>
        <div className="card p-6">
          <select
            className="input"
            value={categoryFilter}
            onChange={(event) => {
              setPage(1);
              setCategoryFilter(event.target.value);
            }}
          >
            <option value="">All categories</option>
            {EXPENSE_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <DataTable
        columns={columns}
        data={expenses}
        loading={loading}
        pagination={{ page, totalPages, total }}
        onPageChange={setPage}
        emptyMessage="No expenses found"
      />

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingExpense ? 'Edit expense' : 'Create expense'}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Title</span>
            <input className="input" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Amount</span>
              <input className="input" step="0.01" type="number" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Date</span>
              <input className="input" type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} />
            </label>
          </div>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Category</span>
            <select className="input" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
              {EXPENSE_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Description</span>
            <textarea className="input min-h-[110px]" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
          </label>

          <div className="flex justify-end gap-3">
            <button className="btn-outline" onClick={closeModal} type="button">
              Cancel
            </button>
            <button className="btn-primary" type="submit">
              {editingExpense ? 'Update expense' : 'Create expense'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
