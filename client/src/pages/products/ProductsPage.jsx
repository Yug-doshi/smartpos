import { useEffect, useMemo, useState } from 'react';
import { FiEdit2, FiFilter, FiPackage, FiPlus, FiSearch, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import categoryService from '../../services/categoryService';
import productService from '../../services/productService';
import { GST_OPTIONS } from '../../lib/constants';
import { formatCurrency, formatNumber, getStatusVariant } from '../../lib/formatters';

const emptyProductForm = {
  name: '',
  sku: '',
  barcode: '',
  category: '',
  price: '',
  costPrice: '',
  gstRate: 18,
  stock: '',
  lowStockThreshold: 10,
  unit: 'pcs',
  description: '',
  isActive: true,
};

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sort, setSort] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [form, setForm] = useState(emptyProductForm);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productService.getProducts({
        page,
        limit: 8,
        search: search || undefined,
        category: categoryFilter || undefined,
        sort: sort || undefined,
      });

      setProducts(response.data?.data || []);
      setTotalPages(response.data?.totalPages || 1);
      setTotal(response.data?.total || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [page, search, categoryFilter, sort]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await categoryService.getCategories();
        setCategories(response.data?.data || []);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Unable to load categories.');
      }
    };

    fetchCategories();
  }, []);

  const categoryOptions = useMemo(
    () => categories.map((category) => ({ value: category._id, label: category.name })),
    [categories]
  );

  const resetModalState = () => {
    setEditingProduct(null);
    setForm(emptyProductForm);
    setImageFile(null);
    setModalOpen(false);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(emptyProductForm);
    setImageFile(null);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || '',
      sku: product.sku || '',
      barcode: product.barcode || '',
      category: product.category?._id || product.category || '',
      price: product.price ?? '',
      costPrice: product.costPrice ?? '',
      gstRate: product.gstRate ?? 18,
      stock: product.stock ?? '',
      lowStockThreshold: product.lowStockThreshold ?? 10,
      unit: product.unit || 'pcs',
      description: product.description || '',
      isActive: product.isActive !== false,
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name || !form.sku || !form.category || !form.price || !form.costPrice) {
      toast.error('Name, SKU, category, price, and cost price are required.');
      return;
    }

    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
    if (imageFile) payload.append('image', imageFile);

    try {
      if (editingProduct) {
        await productService.updateProduct(editingProduct._id, payload);
        toast.success('Product updated.');
      } else {
        await productService.createProduct(payload);
        toast.success('Product created.');
      }

      resetModalState();
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save product.');
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete ${product.name}?`)) return;

    try {
      await productService.deleteProduct(product._id);
      toast.success('Product deleted.');
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete product.');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-900 dark:text-white">{row.name}</p>
          <p className="text-xs text-surface-500 dark:text-surface-400">{row.sku}</p>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => row.category?.name || '--',
    },
    {
      key: 'price',
      label: 'Selling Price',
      render: (row) => formatCurrency(row.price),
    },
    {
      key: 'stock',
      label: 'Stock',
      render: (row) => (
        <div className="space-y-1">
          <p>{formatNumber(row.stock)}</p>
          {row.stock <= row.lowStockThreshold && <Badge variant="warning">Low stock</Badge>}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge variant={getStatusVariant(row.isActive ? 'active' : 'inactive')}>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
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
        title="Products"
        subtitle="Manage sellable inventory, GST configuration, barcode-ready SKUs, and pricing."
      >
        <button className="btn-primary" onClick={openCreateModal} type="button">
          <FiPlus className="h-4 w-4" />
          Add product
        </button>
      </PageHeader>

      <section className="card p-4">
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
          <label className="relative block">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              className="input pl-10"
              placeholder="Search by product name or SKU"
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
            />
          </label>

          <select
            className="input"
            value={categoryFilter}
            onChange={(event) => {
              setPage(1);
              setCategoryFilter(event.target.value);
            }}
          >
            <option value="">All categories</option>
            {categoryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <label className="relative block">
            <FiFilter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <select
              className="input pl-10"
              value={sort}
              onChange={(event) => {
                setPage(1);
                setSort(event.target.value);
              }}
            >
              <option value="">Newest first</option>
              <option value="name_asc">Name A-Z</option>
              <option value="name_desc">Name Z-A</option>
              <option value="price_asc">Price low to high</option>
              <option value="price_desc">Price high to low</option>
              <option value="stock_asc">Stock low to high</option>
              <option value="stock_desc">Stock high to low</option>
            </select>
          </label>
        </div>
      </section>

      <DataTable
        columns={columns}
        data={products}
        loading={loading}
        pagination={{ page, totalPages, total }}
        onPageChange={setPage}
        emptyMessage="No products found"
      />

      <Modal
        isOpen={modalOpen}
        onClose={resetModalState}
        size="lg"
        title={editingProduct ? 'Edit product' : 'Create product'}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Product name
              </span>
              <input className="input" name="name" value={form.name} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                SKU
              </span>
              <input className="input" name="sku" value={form.sku} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Barcode
              </span>
              <input className="input" name="barcode" value={form.barcode} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Category
              </span>
              <select className="input" name="category" value={form.category} onChange={handleChange}>
                <option value="">Select category</option>
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Selling price
              </span>
              <input className="input" min="0" name="price" step="0.01" type="number" value={form.price} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Cost price
              </span>
              <input className="input" min="0" name="costPrice" step="0.01" type="number" value={form.costPrice} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                GST rate
              </span>
              <select className="input" name="gstRate" value={form.gstRate} onChange={handleChange}>
                {GST_OPTIONS.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}%
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Unit
              </span>
              <input className="input" name="unit" value={form.unit} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Opening stock
              </span>
              <input className="input" min="0" name="stock" type="number" value={form.stock} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Low stock threshold
              </span>
              <input className="input" min="0" name="lowStockThreshold" type="number" value={form.lowStockThreshold} onChange={handleChange} />
            </label>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Description
            </span>
            <textarea
              className="input min-h-[110px]"
              name="description"
              value={form.description}
              onChange={handleChange}
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Product image
            </span>
            <input
              className="input file:mr-4 file:rounded-lg file:border-0 file:bg-primary-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
              accept="image/*"
              type="file"
              onChange={(event) => setImageFile(event.target.files?.[0] || null)}
            />
          </label>

          <label className="flex items-center gap-3 rounded-2xl border border-surface-200 px-4 py-3 dark:border-surface-700">
            <input checked={form.isActive} name="isActive" type="checkbox" onChange={handleChange} />
            <span className="text-sm text-surface-700 dark:text-surface-300">Available for sale</span>
          </label>

          <div className="flex justify-end gap-3">
            <button className="btn-outline" onClick={resetModalState} type="button">
              Cancel
            </button>
            <button className="btn-primary" type="submit">
              {editingProduct ? 'Update product' : 'Create product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
