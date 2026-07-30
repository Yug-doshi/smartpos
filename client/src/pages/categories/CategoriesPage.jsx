import { useEffect, useState } from 'react';
import { FiEdit2, FiFolder, FiPlus, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import categoryService from '../../services/categoryService';

const emptyCategory = {
  name: '',
  description: '',
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(emptyCategory);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await categoryService.getCategories();
      setCategories(response.data?.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm(emptyCategory);
    setModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setForm({
      name: category.name || '',
      description: category.description || '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingCategory(null);
    setForm(emptyCategory);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name) {
      toast.error('Category name is required.');
      return;
    }

    try {
      if (editingCategory) {
        await categoryService.updateCategory(editingCategory._id, form);
        toast.success('Category updated.');
      } else {
        await categoryService.createCategory(form);
        toast.success('Category created.');
      }
      closeModal();
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save category.');
    }
  };

  const handleDelete = async (category) => {
    if (!window.confirm(`Delete ${category.name}?`)) return;

    try {
      await categoryService.deleteCategory(category._id);
      toast.success('Category deleted.');
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        subtitle="Structure your catalog so products remain searchable, filterable, and easy to manage."
      >
        <button className="btn-primary" onClick={openCreateModal} type="button">
          <FiPlus className="h-4 w-4" />
          Add category
        </button>
      </PageHeader>

      {loading ? (
        <div className="card grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-36 rounded-3xl skeleton" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="card">
          <EmptyState
            actionLabel="Create category"
            description="Create a few departments so products can be grouped for billing and stock control."
            onAction={openCreateModal}
            title="No categories yet"
          />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <div key={category._id} className="card-hover p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300">
                  <FiFolder className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn-outline px-3 py-2" onClick={() => openEditModal(category)} type="button">
                    <FiEdit2 className="h-4 w-4" />
                  </button>
                  <button className="btn-danger px-3 py-2" onClick={() => handleDelete(category)} type="button">
                    <FiTrash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h2 className="mt-5 text-lg font-semibold text-surface-900 dark:text-white">
                {category.name}
              </h2>
              <p className="mt-2 min-h-[48px] text-sm leading-6 text-surface-500 dark:text-surface-400">
                {category.description || 'No description added yet.'}
              </p>
              <div className="mt-5 rounded-2xl bg-surface-50 px-4 py-3 text-sm text-surface-600 dark:bg-surface-800 dark:text-surface-300">
                {category.productCount || 0} active product(s)
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingCategory ? 'Edit category' : 'Create category'}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Category name
            </span>
            <input
              className="input"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Description
            </span>
            <textarea
              className="input min-h-[110px]"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
            />
          </label>
          <div className="flex justify-end gap-3">
            <button className="btn-outline" onClick={closeModal} type="button">
              Cancel
            </button>
            <button className="btn-primary" type="submit">
              {editingCategory ? 'Update category' : 'Create category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
