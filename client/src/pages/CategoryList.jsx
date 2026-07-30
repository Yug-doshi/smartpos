/**
 * Category List Page
 * -------------------------------------------------
 */

import { useState, useEffect } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiGrid } from 'react-icons/fi';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import categoryService from '../../services/categoryService';
import toast from 'react-hot-toast';

export default function CategoryList() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const { data } = await categoryService.getCategories();
      setCategories(data.data || data || []);
    } catch {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCategories(); }, []);

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditItem(cat);
    setForm({ name: cat.name, description: cat.description || '' });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      if (editItem) {
        await categoryService.updateCategory(editItem._id, form);
        toast.success('Category updated');
      } else {
        await categoryService.createCategory(form);
        toast.success('Category created');
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await categoryService.deleteCategory(deleteId);
      toast.success('Category deleted');
      setDeleteId(null);
      fetchCategories();
    } catch {
      toast.error('Failed to delete category');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-primary-100 dark:bg-primary-900/30
                          flex items-center justify-center">
            <FiGrid className="h-4 w-4 text-primary-600 dark:text-primary-400" />
          </div>
          <span className="font-medium text-surface-900 dark:text-white">{row.name}</span>
        </div>
      ),
    },
    { key: 'description', label: 'Description',
      render: (row) => <span className="text-surface-500 dark:text-surface-400">{row.description || '—'}</span> },
    {
      key: 'productCount', label: 'Products',
      render: (row) => <span className="font-semibold">{row.productCount ?? row.products?.length ?? 0}</span>,
    },
    {
      key: 'actions', label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button onClick={() => openEdit(row)}
                  className="p-2 rounded-lg text-surface-400 hover:text-primary-600
                             hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors">
            <FiEdit2 className="h-4 w-4" />
          </button>
          <button onClick={() => setDeleteId(row._id)}
                  className="p-2 rounded-lg text-surface-400 hover:text-red-600
                             hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="animate-fade-in">
      <PageHeader title="Categories" subtitle="Organize your products"
                  breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Categories' }]}>
        <button onClick={openCreate} className="btn-primary">
          <FiPlus className="h-4 w-4" /> Add Category
        </button>
      </PageHeader>

      <DataTable columns={columns} data={categories} loading={loading}
                 emptyMessage="No categories yet" />

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
             title={editItem ? 'Edit Category' : 'New Category'} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">Name *</label>
            <input value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                   className="input" placeholder="Category name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">Description</label>
            <textarea value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
                      className="input resize-none" rows={3} placeholder="Optional description" />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="btn-outline flex-1">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
                     title="Delete Category" message="This will remove the category. Products in it won't be deleted."
                     confirmText="Delete" variant="danger" />
    </div>
  );
}
