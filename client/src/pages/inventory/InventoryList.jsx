import { useState, useEffect, useCallback } from 'react';
import {
  FiPlus,
  FiMinus,
  FiSearch,
  FiAlertTriangle,
  FiArrowUpCircle,
  FiArrowDownCircle,
  FiPackage,
  FiChevronDown,
  FiTruck,
  FiClipboard,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import inventoryService from '../../services/inventoryService';
import productService from '../../services/productService';
import supplierService from '../../services/supplierService';

const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const InventoryList = () => {
  // Data state
  const [inventory, setInventory] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });

  // Filters
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [stockInModal, setStockInModal] = useState(false);
  const [stockOutModal, setStockOutModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Stock In form
  const [stockInForm, setStockInForm] = useState({
    product: '',
    quantity: '',
    supplier: '',
    purchasePrice: '',
    reference: '',
    notes: '',
  });

  // Stock Out form
  const [stockOutForm, setStockOutForm] = useState({
    product: '',
    quantity: '',
    reason: '',
  });

  const [formErrors, setFormErrors] = useState({});

  // Fetch data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...(typeFilter && { type: typeFilter }),
        ...(search && { search }),
      };
      const [inventoryRes, lowStockRes] = await Promise.all([
        inventoryService.getInventory(params),
        inventoryService.getLowStock(),
      ]);

      const invData = inventoryRes.data?.data || inventoryRes.data;
      setInventory(Array.isArray(invData) ? invData : invData?.records || []);
      setPagination((prev) => ({
        ...prev,
        total: inventoryRes.data?.total || inventoryRes.data?.count || 0,
        totalPages: inventoryRes.data?.totalPages || 1,
      }));

      const lowData = lowStockRes.data?.data || lowStockRes.data;
      setLowStockProducts(Array.isArray(lowData) ? lowData : []);
    } catch (error) {
      toast.error('Failed to load inventory data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, typeFilter, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Fetch products and suppliers for modals
  useEffect(() => {
    const fetchDependencies = async () => {
      try {
        const [prodRes, supRes] = await Promise.all([
          productService.getProducts({ limit: 500 }),
          supplierService.getSuppliers({ limit: 500 }),
        ]);
        const prodData = prodRes.data?.data || prodRes.data;
        setProducts(Array.isArray(prodData) ? prodData : prodData?.products || []);
        const supData = supRes.data?.data || supRes.data;
        setSuppliers(Array.isArray(supData) ? supData : []);
      } catch (err) {
        console.error('Failed to fetch products/suppliers:', err);
      }
    };
    fetchDependencies();
  }, []);

  // Open Stock In modal
  const openStockIn = () => {
    setStockInForm({ product: '', quantity: '', supplier: '', purchasePrice: '', reference: '', notes: '' });
    setFormErrors({});
    setStockInModal(true);
  };

  // Open Stock Out modal
  const openStockOut = () => {
    setStockOutForm({ product: '', quantity: '', reason: '' });
    setFormErrors({});
    setStockOutModal(true);
  };

  // Handle Stock In submit
  const handleStockIn = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!stockInForm.product) errors.product = 'Product is required';
    if (!stockInForm.quantity || parseInt(stockInForm.quantity) <= 0) errors.quantity = 'Valid quantity is required';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      await inventoryService.addStockIn({
        product: stockInForm.product,
        quantity: parseInt(stockInForm.quantity),
        supplier: stockInForm.supplier || undefined,
        purchasePrice: stockInForm.purchasePrice ? parseFloat(stockInForm.purchasePrice) : undefined,
        reference: stockInForm.reference || undefined,
        notes: stockInForm.notes || undefined,
      });
      toast.success('Stock added successfully');
      setStockInModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add stock');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Stock Out submit
  const handleStockOut = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!stockOutForm.product) errors.product = 'Product is required';
    if (!stockOutForm.quantity || parseInt(stockOutForm.quantity) <= 0) errors.quantity = 'Valid quantity is required';

    // Check available stock
    const selectedProduct = products.find((p) => p._id === stockOutForm.product);
    const availableStock = selectedProduct?.stock ?? selectedProduct?.quantity ?? 0;
    if (parseInt(stockOutForm.quantity) > availableStock) {
      errors.quantity = `Only ${availableStock} units available`;
    }

    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      await inventoryService.addStockOut({
        product: stockOutForm.product,
        quantity: parseInt(stockOutForm.quantity),
        reason: stockOutForm.reason || undefined,
      });
      toast.success('Stock removed successfully');
      setStockOutModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to remove stock');
    } finally {
      setSubmitting(false);
    }
  };

  // Table columns
  const columns = [
    {
      key: 'date',
      label: 'Date',
      render: (row) => (
        <span className="text-sm text-surface-600 dark:text-surface-400">
          {formatDate(row.createdAt || row.date)}
        </span>
      ),
    },
    {
      key: 'product',
      label: 'Product',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-surface-100 dark:bg-surface-700 flex items-center justify-center flex-shrink-0">
            <FiPackage className="w-4 h-4 text-surface-500" />
          </div>
          <span className="font-medium text-surface-900 dark:text-white">
            {row.product?.name || row.productName || 'Unknown Product'}
          </span>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (row) => (
        <Badge
          variant={row.type === 'stock_in' || row.type === 'in' ? 'success' : 'danger'}
          size="sm"
        >
          {row.type === 'stock_in' || row.type === 'in' ? '↑ Stock In' : '↓ Stock Out'}
        </Badge>
      ),
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (row) => (
        <span className="font-semibold text-surface-900 dark:text-white">
          {row.type === 'stock_in' || row.type === 'in' ? '+' : '-'}
          {row.quantity}
        </span>
      ),
    },
    {
      key: 'supplier',
      label: 'Supplier',
      render: (row) => (
        <span className="text-sm text-surface-600 dark:text-surface-400">
          {row.supplier?.name || row.supplierName || '—'}
        </span>
      ),
    },
    {
      key: 'reference',
      label: 'Reference',
      render: (row) => (
        <span className="text-sm font-mono text-surface-500 dark:text-surface-400">
          {row.reference || '—'}
        </span>
      ),
    },
    {
      key: 'addedBy',
      label: 'Added By',
      render: (row) => (
        <span className="text-sm text-surface-600 dark:text-surface-400">
          {row.addedBy?.name || row.user?.name || '—'}
        </span>
      ),
    },
  ];

  // Get selected product stock for Stock Out
  const selectedProductStock = stockOutForm.product
    ? products.find((p) => p._id === stockOutForm.product)?.stock ??
      products.find((p) => p._id === stockOutForm.product)?.quantity ??
      0
    : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Inventory Management"
        subtitle="Track stock movements and manage inventory levels"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Inventory' }]}
      />

      {/* ── Quick Actions ─────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={openStockIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent-600 hover:bg-accent-700 text-white font-semibold rounded-xl shadow-soft hover:shadow-glow-accent transition-all duration-200"
        >
          <FiArrowUpCircle className="w-4 h-4" />
          Stock In
        </button>
        <button
          onClick={openStockOut}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl shadow-soft transition-all duration-200"
        >
          <FiArrowDownCircle className="w-4 h-4" />
          Stock Out
        </button>
      </div>

      {/* ── Low Stock Alerts ──────────────────────────────────────── */}
      {lowStockProducts.length > 0 && (
        <div className="animate-slide-up">
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-3 flex items-center gap-2">
            <FiAlertTriangle className="w-5 h-5 text-amber-500" />
            Low Stock Alerts ({lowStockProducts.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {lowStockProducts.slice(0, 8).map((product) => {
              const stock = product.stock ?? product.quantity ?? 0;
              const threshold = product.lowStockThreshold ?? product.minStock ?? 10;
              const percentage = Math.min((stock / Math.max(threshold, 1)) * 100, 100);
              const isOut = stock <= 0;

              return (
                <div
                  key={product._id}
                  className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-4"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="text-sm font-semibold text-surface-900 dark:text-white truncate pr-2">
                      {product.name}
                    </h4>
                    <Badge variant={isOut ? 'danger' : 'warning'} size="sm">
                      {isOut ? 'Out' : 'Low'}
                    </Badge>
                  </div>
                  <p className="text-2xl font-bold text-surface-900 dark:text-white mb-2">
                    {stock}
                    <span className="text-sm font-normal text-surface-500 dark:text-surface-400 ml-1">
                      / {threshold}
                    </span>
                  </p>
                  <div className="w-full bg-surface-100 dark:bg-surface-700 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        isOut ? 'bg-red-500' : percentage < 50 ? 'bg-amber-500' : 'bg-accent-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Filters ───────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              placeholder="Search by product name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 transition-all duration-200"
            />
          </div>
          <div className="relative">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="appearance-none pl-4 pr-10 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-surface-700 dark:text-surface-300 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 transition-all duration-200 cursor-pointer"
            >
              <option value="">All Types</option>
              <option value="stock_in">Stock In</option>
              <option value="stock_out">Stock Out</option>
            </select>
            <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* ── Inventory History Table ───────────────────────────────── */}
      <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700">
        <DataTable
          columns={columns}
          data={inventory}
          loading={loading}
          pagination={pagination}
          onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          emptyMessage="No inventory records found"
        />
      </div>

      {/* ── Stock In Modal ────────────────────────────────────────── */}
      <Modal isOpen={stockInModal} onClose={() => setStockInModal(false)} title="Stock In" size="md">
        <form onSubmit={handleStockIn} className="space-y-4">
          {/* Product */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Product <span className="text-red-500">*</span>
            </label>
            <select
              value={stockInForm.product}
              onChange={(e) => {
                setStockInForm((prev) => ({ ...prev, product: e.target.value }));
                if (formErrors.product) setFormErrors((prev) => ({ ...prev, product: '' }));
              }}
              className={`w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white transition-all duration-200 focus:outline-none focus:ring-2 cursor-pointer ${
                formErrors.product
                  ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-900'
                  : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500'
              }`}
            >
              <option value="">Select a product</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} (Stock: {p.stock ?? p.quantity ?? 0})
                </option>
              ))}
            </select>
            {formErrors.product && <p className="mt-1 text-sm text-red-500">{formErrors.product}</p>}
          </div>

          {/* Quantity & Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={stockInForm.quantity}
                onChange={(e) => {
                  setStockInForm((prev) => ({ ...prev, quantity: e.target.value }));
                  if (formErrors.quantity) setFormErrors((prev) => ({ ...prev, quantity: '' }));
                }}
                placeholder="0"
                className={`w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 ${
                  formErrors.quantity
                    ? 'border-red-400 focus:ring-red-200'
                    : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900'
                }`}
              />
              {formErrors.quantity && <p className="mt-1 text-sm text-red-500">{formErrors.quantity}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={stockInForm.purchasePrice}
                onChange={(e) => setStockInForm((prev) => ({ ...prev, purchasePrice: e.target.value }))}
                placeholder="0.00"
                className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900"
              />
            </div>
          </div>

          {/* Supplier */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Supplier
            </label>
            <select
              value={stockInForm.supplier}
              onChange={(e) => setStockInForm((prev) => ({ ...prev, supplier: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 cursor-pointer"
            >
              <option value="">Select supplier (optional)</option>
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name || s.company}
                </option>
              ))}
            </select>
          </div>

          {/* Reference & Notes */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Reference / Invoice No.
            </label>
            <input
              type="text"
              value={stockInForm.reference}
              onChange={(e) => setStockInForm((prev) => ({ ...prev, reference: e.target.value }))}
              placeholder="e.g., PO-2024-001"
              className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Notes
            </label>
            <textarea
              value={stockInForm.notes}
              onChange={(e) => setStockInForm((prev) => ({ ...prev, notes: e.target.value }))}
              rows={2}
              placeholder="Optional notes..."
              className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 bg-accent-600 hover:bg-accent-700 disabled:bg-accent-400 text-white font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <FiArrowUpCircle className="w-4 h-4" />
              )}
              {submitting ? 'Adding...' : 'Add Stock'}
            </button>
            <button
              type="button"
              onClick={() => setStockInModal(false)}
              className="flex-1 py-2.5 bg-surface-100 dark:bg-surface-700 text-surface-700 dark:text-surface-300 font-semibold rounded-lg hover:bg-surface-200 dark:hover:bg-surface-600 transition-all duration-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Stock Out Modal ───────────────────────────────────────── */}
      <Modal isOpen={stockOutModal} onClose={() => setStockOutModal(false)} title="Stock Out" size="md">
        <form onSubmit={handleStockOut} className="space-y-4">
          {/* Product */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Product <span className="text-red-500">*</span>
            </label>
            <select
              value={stockOutForm.product}
              onChange={(e) => {
                setStockOutForm((prev) => ({ ...prev, product: e.target.value }));
                if (formErrors.product) setFormErrors((prev) => ({ ...prev, product: '' }));
              }}
              className={`w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white transition-all duration-200 focus:outline-none focus:ring-2 cursor-pointer ${
                formErrors.product
                  ? 'border-red-400 focus:ring-red-200'
                  : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900'
              }`}
            >
              <option value="">Select a product</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} (Stock: {p.stock ?? p.quantity ?? 0})
                </option>
              ))}
            </select>
            {formErrors.product && <p className="mt-1 text-sm text-red-500">{formErrors.product}</p>}
            {selectedProductStock !== null && (
              <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
                Available: <span className="font-semibold">{selectedProductStock} units</span>
              </p>
            )}
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Quantity <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              max={selectedProductStock || undefined}
              value={stockOutForm.quantity}
              onChange={(e) => {
                setStockOutForm((prev) => ({ ...prev, quantity: e.target.value }));
                if (formErrors.quantity) setFormErrors((prev) => ({ ...prev, quantity: '' }));
              }}
              placeholder="0"
              className={`w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 ${
                formErrors.quantity
                  ? 'border-red-400 focus:ring-red-200'
                  : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900'
              }`}
            />
            {formErrors.quantity && <p className="mt-1 text-sm text-red-500">{formErrors.quantity}</p>}
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Reason
            </label>
            <select
              value={stockOutForm.reason}
              onChange={(e) => setStockOutForm((prev) => ({ ...prev, reason: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 cursor-pointer"
            >
              <option value="">Select reason</option>
              <option value="damaged">Damaged</option>
              <option value="expired">Expired</option>
              <option value="lost">Lost</option>
              <option value="returned_to_supplier">Returned to Supplier</option>
              <option value="adjustment">Stock Adjustment</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <FiArrowDownCircle className="w-4 h-4" />
              )}
              {submitting ? 'Removing...' : 'Remove Stock'}
            </button>
            <button
              type="button"
              onClick={() => setStockOutModal(false)}
              className="flex-1 py-2.5 bg-surface-100 dark:bg-surface-700 text-surface-700 dark:text-surface-300 font-semibold rounded-lg hover:bg-surface-200 dark:hover:bg-surface-600 transition-all duration-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InventoryList;
