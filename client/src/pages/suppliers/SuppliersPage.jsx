import { useEffect, useState } from 'react';
import { FiClock, FiEdit2, FiPlus, FiTrash2, FiTruck } from 'react-icons/fi';
import toast from 'react-hot-toast';

import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import supplierService from '../../services/supplierService';
import { formatCurrency, formatDateTime } from '../../lib/formatters';

const emptySupplier = {
  name: '',
  company: '',
  email: '',
  phone: '',
  gstin: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [form, setForm] = useState(emptySupplier);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const response = await supplierService.getSuppliers({
        page,
        limit: 8,
        search: search || undefined,
      });
      setSuppliers(response.data?.data || []);
      setTotalPages(response.data?.totalPages || 1);
      setTotal(response.data?.total || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load suppliers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, [page, search]);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setForm(emptySupplier);
    setModalOpen(true);
  };

  const openEditModal = (supplier) => {
    setEditingSupplier(supplier);
    setForm({
      name: supplier.name || '',
      company: supplier.company || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      gstin: supplier.gstin || '',
      street: supplier.address?.street || '',
      city: supplier.address?.city || '',
      state: supplier.address?.state || '',
      pincode: supplier.address?.pincode || '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingSupplier(null);
    setForm(emptySupplier);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name || !form.phone) {
      toast.error('Supplier name and phone are required.');
      return;
    }

    const payload = {
      name: form.name,
      company: form.company,
      email: form.email || undefined,
      phone: form.phone,
      gstin: form.gstin,
      address: {
        street: form.street,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
      },
    };

    try {
      if (editingSupplier) {
        await supplierService.updateSupplier(editingSupplier._id, payload);
        toast.success('Supplier updated.');
      } else {
        await supplierService.createSupplier(payload);
        toast.success('Supplier created.');
      }

      closeModal();
      fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save supplier.');
    }
  };

  const handleDelete = async (supplier) => {
    if (!window.confirm(`Delete ${supplier.company || supplier.name}?`)) return;

    try {
      await supplierService.deleteSupplier(supplier._id);
      toast.success('Supplier deleted.');
      fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete supplier.');
    }
  };

  const openHistory = async (supplier) => {
    try {
      const response = await supplierService.getSupplierPurchases(supplier._id, { limit: 10 });
      setSelectedSupplier(supplier);
      setPurchaseHistory(response.data?.data || []);
      setHistoryOpen(true);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load supplier purchases.');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Supplier',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-900 dark:text-white">{row.company || row.name}</p>
          <p className="text-xs text-surface-500 dark:text-surface-400">{row.name}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      label: 'Contact',
      render: (row) => (
        <div>
          <p>{row.phone}</p>
          <p className="text-xs text-surface-500 dark:text-surface-400">{row.email || '--'}</p>
        </div>
      ),
    },
    {
      key: 'gstin',
      label: 'GSTIN',
      render: (row) => row.gstin || '--',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button className="btn-outline px-3 py-2" onClick={() => openHistory(row)} type="button">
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
        title="Suppliers"
        subtitle="Maintain vendor contacts, GST details, and inbound purchase records for inventory control."
      >
        <button className="btn-primary" onClick={openCreateModal} type="button">
          <FiPlus className="h-4 w-4" />
          Add supplier
        </button>
      </PageHeader>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300">
              <FiTruck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-surface-500 dark:text-surface-400">Supplier network</p>
              <p className="text-2xl font-semibold text-surface-900 dark:text-white">{total}</p>
            </div>
          </div>

          <input
            className="input max-w-sm"
            placeholder="Search supplier name, company, or phone"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </div>
      </section>

      <DataTable
        columns={columns}
        data={suppliers}
        loading={loading}
        pagination={{ page, totalPages, total }}
        onPageChange={setPage}
        emptyMessage="No suppliers found"
      />

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editingSupplier ? 'Edit supplier' : 'Create supplier'}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Contact name</span>
              <input className="input" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Company</span>
              <input className="input" value={form.company} onChange={(event) => setForm((current) => ({ ...current, company: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Phone</span>
              <input className="input" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Email</span>
              <input className="input" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
            </label>
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">GSTIN</span>
              <input className="input" value={form.gstin} onChange={(event) => setForm((current) => ({ ...current, gstin: event.target.value }))} />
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
              {editingSupplier ? 'Update supplier' : 'Create supplier'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`Purchase history${selectedSupplier ? ` - ${selectedSupplier.company || selectedSupplier.name}` : ''}`}
        size="lg"
      >
        <div className="space-y-3">
          {purchaseHistory.map((record) => (
            <div key={record._id} className="rounded-2xl border border-surface-200 p-4 dark:border-surface-700">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-surface-900 dark:text-white">{record.product?.name}</p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    {formatDateTime(record.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-surface-900 dark:text-white">
                    {record.quantity} units
                  </p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    {record.purchasePrice ? formatCurrency(record.purchasePrice) : '--'}
                  </p>
                </div>
              </div>
            </div>
          ))}
          {purchaseHistory.length === 0 && (
            <p className="text-sm text-surface-500 dark:text-surface-400">No purchase records found.</p>
          )}
        </div>
      </Modal>
    </div>
  );
}
