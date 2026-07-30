import { useEffect, useState } from 'react';
import { FiClock, FiEdit2, FiPlus, FiTrash2, FiUsers } from 'react-icons/fi';
import toast from 'react-hot-toast';

import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import customerService from '../../services/customerService';
import { formatCurrency, formatDateTime, formatNumber } from '../../lib/formatters';

const emptyCustomer = {
  name: '',
  email: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [form, setForm] = useState(emptyCustomer);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await customerService.getCustomers({
        page,
        limit: 8,
        search: search || undefined,
      });

      setCustomers(response.data?.data || []);
      setTotalPages(response.data?.totalPages || 1);
      setTotal(response.data?.total || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [page, search]);

  const closeModal = () => {
    setModalOpen(false);
    setEditingCustomer(null);
    setForm(emptyCustomer);
  };

  const openCreateModal = () => {
    setEditingCustomer(null);
    setForm(emptyCustomer);
    setModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setForm({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      street: customer.address?.street || '',
      city: customer.address?.city || '',
      state: customer.address?.state || '',
      pincode: customer.address?.pincode || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name || !form.phone) {
      toast.error('Customer name and phone are required.');
      return;
    }

    const payload = {
      name: form.name,
      email: form.email || undefined,
      phone: form.phone,
      address: {
        street: form.street,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
      },
    };

    try {
      if (editingCustomer) {
        await customerService.updateCustomer(editingCustomer._id, payload);
        toast.success('Customer updated.');
      } else {
        await customerService.createCustomer(payload);
        toast.success('Customer created.');
      }
      closeModal();
      fetchCustomers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save customer.');
    }
  };

  const handleDelete = async (customer) => {
    if (!window.confirm(`Delete ${customer.name}?`)) return;

    try {
      await customerService.deleteCustomer(customer._id);
      toast.success('Customer deleted.');
      fetchCustomers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete customer.');
    }
  };

  const openPurchaseHistory = async (customer) => {
    try {
      const response = await customerService.getCustomerPurchases(customer._id, { limit: 10 });
      setSelectedCustomer(customer);
      setPurchaseHistory(response.data?.data || []);
      setHistoryOpen(true);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load purchase history.');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-900 dark:text-white">{row.name}</p>
          <p className="text-xs text-surface-500 dark:text-surface-400">{row.phone}</p>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      render: (row) => row.email || '--',
    },
    {
      key: 'loyaltyPoints',
      label: 'Loyalty',
      render: (row) => <Badge variant="info">{formatNumber(row.loyaltyPoints)} pts</Badge>,
    },
    {
      key: 'totalSpent',
      label: 'Lifetime value',
      render: (row) => formatCurrency(row.totalSpent),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button className="btn-outline px-3 py-2" onClick={() => openPurchaseHistory(row)} type="button">
            <FiClock className="h-4 w-4" />
          </button>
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
        title="Customers"
        subtitle="Track loyalty, purchase history, and customer details for a better repeat-sales engine."
      >
        <button className="btn-primary" onClick={openCreateModal} type="button">
          <FiPlus className="h-4 w-4" />
          Add customer
        </button>
      </PageHeader>

      <section className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="card p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300">
              <FiUsers className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-surface-500 dark:text-surface-400">Customer base</p>
              <p className="text-2xl font-semibold text-surface-900 dark:text-white">
                {formatNumber(total)}
              </p>
            </div>
          </div>
          <div className="mt-5">
            <input
              className="input"
              placeholder="Search by name, phone, or email"
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
            />
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white">CRM notes</h2>
          <p className="mt-3 text-sm leading-6 text-surface-500 dark:text-surface-400">
            Add repeat shoppers during checkout, review their purchase history, and identify high
            value customers who should be invited into promotions or loyalty campaigns.
          </p>
        </div>
      </section>

      <DataTable
        columns={columns}
        data={customers}
        loading={loading}
        pagination={{ page, totalPages, total }}
        onPageChange={setPage}
        emptyMessage="No customers found"
      />

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingCustomer ? 'Edit customer' : 'Create customer'}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Name</span>
              <input className="input" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Phone</span>
              <input className="input" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
            </label>
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Email</span>
              <input className="input" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
            </label>
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Street</span>
              <input className="input" value={form.street} onChange={(event) => setForm((current) => ({ ...current, street: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">City</span>
              <input className="input" value={form.city} onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">State</span>
              <input className="input" value={form.state} onChange={(event) => setForm((current) => ({ ...current, state: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Pincode</span>
              <input className="input" value={form.pincode} onChange={(event) => setForm((current) => ({ ...current, pincode: event.target.value }))} />
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button className="btn-outline" onClick={closeModal} type="button">
              Cancel
            </button>
            <button className="btn-primary" type="submit">
              {editingCustomer ? 'Update customer' : 'Create customer'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`Purchase history${selectedCustomer ? ` - ${selectedCustomer.name}` : ''}`}
        size="lg"
      >
        <div className="space-y-3">
          {purchaseHistory.map((sale) => (
            <div key={sale._id} className="rounded-2xl border border-surface-200 p-4 dark:border-surface-700">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-surface-900 dark:text-white">{sale.invoiceNumber}</p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    {formatDateTime(sale.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-surface-900 dark:text-white">{formatCurrency(sale.grandTotal)}</p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    Cashier: {sale.cashier?.name || 'System'}
                  </p>
                </div>
              </div>
            </div>
          ))}
          {purchaseHistory.length === 0 && (
            <p className="text-sm text-surface-500 dark:text-surface-400">No purchases found.</p>
          )}
        </div>
      </Modal>
    </div>
  );
}
