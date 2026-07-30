import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FiPlus,
  FiSearch,
  FiGrid,
  FiList,
  FiEdit2,
  FiTrash2,
  FiPackage,
  FiFilter,
  FiChevronDown,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';

const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const ProductList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'createdAt');
  const [pagination, setPagination] = useState({
    page: parseInt(searchParams.get('page')) || 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, product: null });

  // Fetch categories for filter
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await categoryService.getCategories();
        setCategories(res.data?.data || res.data || []);
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...(search && { search }),
        ...(categoryFilter && { category: categoryFilter }),
        ...(sortBy && { sort: sortBy }),
      };
      const res = await productService.getProducts(params);
      const responseData = res.data?.data || res.data;
      setProducts(Array.isArray(responseData) ? responseData : responseData?.products || []);
      setPagination((prev) => ({
        ...prev,
        total: res.data?.total || res.data?.count || 0,
        totalPages: res.data?.totalPages || Math.ceil((res.data?.total || 0) / prev.limit),
      }));
    } catch (error) {
      toast.error('Failed to load products');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, categoryFilter, sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Handle delete
  const handleDelete = async () => {
    if (!deleteDialog.product) return;
    try {
      await productService.deleteProduct(deleteDialog.product._id);
      toast.success('Product deleted successfully');
      setDeleteDialog({ isOpen: false, product: null });
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete product');
    }
  };

  // Get stock status
  const getStockStatus = (product) => {
    const stock = product.stock ?? product.quantity ?? 0;
    const threshold = product.lowStockThreshold ?? product.minStock ?? 10;
    if (stock <= 0) return { label: 'Out of Stock', variant: 'danger' };
    if (stock <= threshold) return { label: 'Low Stock', variant: 'warning' };
    return { label: 'In Stock', variant: 'success' };
  };

  // Table columns for list view
  const columns = [
    {
      key: 'image',
      label: '',
      render: (row) => (
        <div className="w-10 h-10 rounded-lg overflow-hidden bg-surface-100 dark:bg-surface-700 flex-shrink-0">
          {row.image ? (
            <img src={row.image} alt={row.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <FiPackage className="w-5 h-5 text-surface-400" />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'name',
      label: 'Product Name',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-900 dark:text-white">{row.name}</p>
          {row.description && (
            <p className="text-xs text-surface-500 dark:text-surface-400 truncate max-w-xs">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    { key: 'sku', label: 'SKU', render: (row) => <span className="font-mono text-sm">{row.sku || '—'}</span> },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <Badge variant="default" size="sm">
          {row.category?.name || row.categoryName || '—'}
        </Badge>
      ),
    },
    { key: 'price', label: 'Price', render: (row) => <span className="font-semibold">{formatCurrency(row.price)}</span> },
    {
      key: 'stock',
      label: 'Stock',
      render: (row) => {
        const status = getStockStatus(row);
        return (
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.stock ?? row.quantity ?? 0}</span>
            <Badge variant={status.variant} size="sm">
              {status.label}
            </Badge>
          </div>
        );
      },
    },
    { key: 'gstRate', label: 'GST', render: (row) => <span>{row.gstRate ?? 0}%</span> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/products/${row._id}/edit`)}
            className="p-2 text-surface-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-all duration-200"
            title="Edit"
          >
            <FiEdit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeleteDialog({ isOpen: true, product: row })}
            className="p-2 text-surface-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all duration-200"
            title="Delete"
          >
            <FiTrash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Products"
        subtitle={`${pagination.total} products in your catalog`}
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Products' }]}
      >
        <Link
          to="/products/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl shadow-soft hover:shadow-glow transition-all duration-200"
        >
          <FiPlus className="w-4 h-4" />
          Add Product
        </Link>
      </PageHeader>

      {/* ── Filter Bar ────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          {/* Search */}
          <div className="relative flex-1 w-full">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              placeholder="Search products by name, SKU, or barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 transition-all duration-200"
            />
          </div>

          {/* Category filter */}
          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="appearance-none pl-4 pr-10 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 transition-all duration-200 cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
          </div>

          {/* Sort */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none pl-4 pr-10 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 transition-all duration-200 cursor-pointer"
            >
              <option value="createdAt">Newest First</option>
              <option value="-createdAt">Oldest First</option>
              <option value="name">Name A-Z</option>
              <option value="-name">Name Z-A</option>
              <option value="-price">Price: High to Low</option>
              <option value="price">Price: Low to High</option>
              <option value="stock">Stock: Low to High</option>
            </select>
            <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
          </div>

          {/* View Toggle */}
          <div className="flex border border-surface-200 dark:border-surface-600 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2.5 transition-all duration-200 ${
                viewMode === 'grid'
                  ? 'bg-primary-600 text-white'
                  : 'bg-surface-50 dark:bg-surface-900 text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'
              }`}
            >
              <FiGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2.5 transition-all duration-200 ${
                viewMode === 'list'
                  ? 'bg-primary-600 text-white'
                  : 'bg-surface-50 dark:bg-surface-900 text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'
              }`}
            >
              <FiList className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Product Display ───────────────────────────────────────── */}
      {loading ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 overflow-hidden"
              >
                <div className="h-40 bg-surface-100 dark:bg-surface-700 animate-shimmer bg-gradient-to-r from-surface-200 via-surface-100 to-surface-200 dark:from-surface-700 dark:via-surface-600 dark:to-surface-700 bg-[length:200%_100%]" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-surface-200 dark:bg-surface-700 rounded w-3/4 animate-shimmer bg-gradient-to-r from-surface-200 via-surface-100 to-surface-200 dark:from-surface-700 dark:via-surface-600 dark:to-surface-700 bg-[length:200%_100%]" />
                  <div className="h-3 bg-surface-200 dark:bg-surface-700 rounded w-1/2 animate-shimmer bg-gradient-to-r from-surface-200 via-surface-100 to-surface-200 dark:from-surface-700 dark:via-surface-600 dark:to-surface-700 bg-[length:200%_100%]" />
                  <div className="flex justify-between">
                    <div className="h-5 bg-surface-200 dark:bg-surface-700 rounded w-20" />
                    <div className="h-5 bg-surface-200 dark:bg-surface-700 rounded w-16" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <LoadingSpinner />
        )
      ) : products.length === 0 ? (
        <EmptyState
          icon={FiPackage}
          title="No products found"
          description={
            search || categoryFilter
              ? 'Try adjusting your filters or search terms.'
              : 'Get started by adding your first product to the catalog.'
          }
          actionLabel={!search && !categoryFilter ? 'Add Product' : undefined}
          onAction={!search && !categoryFilter ? () => navigate('/products/new') : undefined}
        />
      ) : viewMode === 'grid' ? (
        /* ── Grid View ──────────────────────────────────────────── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((product, index) => {
            const stockStatus = getStockStatus(product);
            return (
              <div
                key={product._id}
                className="group bg-white dark:bg-surface-800 rounded-xl shadow-card hover:shadow-card-hover border border-surface-200 dark:border-surface-700 overflow-hidden transition-all duration-200 animate-slide-up"
                style={{ animationDelay: `${index * 40}ms` }}
              >
                {/* Image */}
                <div className="relative h-40 bg-gradient-to-br from-primary-100 to-accent-100 dark:from-primary-900/30 dark:to-accent-900/30 overflow-hidden">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FiPackage className="w-12 h-12 text-primary-300 dark:text-primary-700" />
                    </div>
                  )}
                  {/* Stock badge overlay */}
                  <div className="absolute top-3 right-3">
                    <Badge variant={stockStatus.variant} size="sm">
                      {stockStatus.label}
                    </Badge>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4">
                  {/* Category */}
                  <p className="text-xs font-medium text-primary-600 dark:text-primary-400 mb-1">
                    {product.category?.name || product.categoryName || 'Uncategorized'}
                  </p>
                  {/* Name */}
                  <h3 className="font-semibold text-surface-900 dark:text-white truncate mb-2">
                    {product.name}
                  </h3>
                  {/* Price and stock */}
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-surface-900 dark:text-white">
                      {formatCurrency(product.price)}
                    </span>
                    <span className="text-sm text-surface-500 dark:text-surface-400">
                      Stock: {product.stock ?? product.quantity ?? 0}
                    </span>
                  </div>
                  {/* Actions */}
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-surface-100 dark:border-surface-700">
                    <button
                      onClick={() => navigate(`/products/${product._id}/edit`)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-900/40 transition-all duration-200"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteDialog({ isOpen: true, product })}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-all duration-200"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── List View (DataTable) ──────────────────────────────── */
        <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700">
          <DataTable
            columns={columns}
            data={products}
            loading={loading}
            pagination={pagination}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
            emptyMessage="No products found"
          />
        </div>
      )}

      {/* ── Grid View Pagination ──────────────────────────────────── */}
      {viewMode === 'grid' && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
            disabled={pagination.page <= 1}
            className="px-4 py-2 rounded-lg border border-surface-200 dark:border-surface-600 text-surface-700 dark:text-surface-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-surface-50 dark:hover:bg-surface-700 transition-all duration-200"
          >
            Previous
          </button>
          <span className="text-sm text-surface-500 dark:text-surface-400 px-4">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
            disabled={pagination.page >= pagination.totalPages}
            className="px-4 py-2 rounded-lg border border-surface-200 dark:border-surface-600 text-surface-700 dark:text-surface-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-surface-50 dark:hover:bg-surface-700 transition-all duration-200"
          >
            Next
          </button>
        </div>
      )}

      {/* ── Delete Confirmation ───────────────────────────────────── */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, product: null })}
        onConfirm={handleDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteDialog.product?.name}"? This action cannot be undone.`}
      />
    </div>
  );
};

export default ProductList;
