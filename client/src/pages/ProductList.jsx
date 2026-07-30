/**
 * Product List Page
 * -------------------------------------------------
 * Displays products in a table with search, filters,
 * and CRUD actions.
 */

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiFilter } from 'react-icons/fi';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import productService from '../../services/productService';
import toast from 'react-hot-toast';

export default function ProductList() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [deleteId, setDeleteId] = useState(null);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data } = await productService.getProducts({ page, limit: 10, search });
      setProducts(data.data || data.products || []);
      setPagination({
        page: data.page || page,
        totalPages: data.totalPages || 1,
        total: data.total || 0,
      });
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [page, search]);

  const handleDelete = async () => {
    try {
      await productService.deleteProduct(deleteId);
      toast.success('Product deleted');
      setDeleteId(null);
      fetchProducts();
    } catch {
      toast.error('Failed to delete product');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-surface-100 dark:bg-surface-700
                          flex items-center justify-center overflow-hidden flex-shrink-0">
            {row.image ? (
              <img src={`http://localhost:5000${row.image}`} alt={row.name}
                   className="h-full w-full object-cover" />
            ) : (
              <span className="text-lg">📦</span>
            )}
          </div>
          <div>
            <p className="font-medium text-surface-900 dark:text-white">{row.name}</p>
            <p className="text-xs text-surface-400">{row.sku || '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <Badge variant="info">{row.category?.name || 'Uncategorized'}</Badge>
      ),
    },
    {
      key: 'price',
      label: 'Price',
      render: (row) => (
        <span className="font-semibold">₹{(row.sellingPrice || row.price || 0).toLocaleString()}</span>
      ),
    },
    {
      key: 'stock',
      label: 'Stock',
      render: (row) => (
        <Badge variant={row.stock <= (row.reorderLevel || 10) ? 'danger' : 'success'}>
          {row.stock ?? 0}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/products/${row._id}/edit`); }}
            className="p-2 rounded-lg text-surface-400 hover:text-primary-600
                       hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
          >
            <FiEdit2 className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setDeleteId(row._id); }}
            className="p-2 rounded-lg text-surface-400 hover:text-red-600
                       hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Products"
        subtitle="Manage your product catalog"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Products' }]}
      >
        <Link to="/products/new" className="btn-primary">
          <FiPlus className="h-4 w-4" />
          Add Product
        </Link>
      </PageHeader>

      {/* Search bar */}
      <div className="mb-5">
        <div className="relative max-w-md">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search products..."
            className="input pl-10"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={products}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        emptyMessage="No products found"
      />

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
