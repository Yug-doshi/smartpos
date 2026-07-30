import { useEffect, useState } from 'react';
import { FiAlertTriangle, FiArrowDownCircle, FiArrowUpCircle, FiPackage, FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';

import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import inventoryService from '../../services/inventoryService';
import productService from '../../services/productService';
import supplierService from '../../services/supplierService';
import { formatCurrency, formatDateTime, formatNumber, getStatusVariant } from '../../lib/formatters';

const emptyMovementForm = {
  product: '',
  quantity: 1,
  reason: '',
  supplier: '',
  purchasePrice: '',
  reference: '',
  notes: '',
};

export default function InventoryPage() {
  const [records, setRecords] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [movementType, setMovementType] = useState('stock_in');
  const [form, setForm] = useState(emptyMovementForm);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const [recordResponse, lowStockResponse, productResponse, supplierResponse] = await Promise.all([
        inventoryService.getInventory({ page, limit: 8 }),
        inventoryService.getLowStock(),
        productService.getProducts({ limit: 100 }),
        supplierService.getSuppliers({ limit: 100 }),
      ]);

      setRecords(recordResponse.data?.data || []);
      setTotalPages(recordResponse.data?.totalPages || 1);
      setTotal(recordResponse.data?.total || 0);
      setLowStock(lowStockResponse.data?.data || []);
      setProducts(productResponse.data?.data || []);
      setSuppliers(supplierResponse.data?.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [page]);

  const openMovementModal = (type) => {
    setMovementType(type);
    setForm(emptyMovementForm);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setForm(emptyMovementForm);
    setMovementType('stock_in');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.product || !form.quantity) {
      toast.error('Product and quantity are required.');
      return;
    }

    try {
      if (movementType === 'stock_in') {
        await inventoryService.addStockIn(form);
        toast.success('Stock added successfully.');
      } else {
        await inventoryService.addStockOut(form);
        toast.success('Stock removed successfully.');
      }

      closeModal();
      fetchInventory();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save stock movement.');
    }
  };

  const columns = [
    {
      key: 'product',
      label: 'Product',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-900 dark:text-white">{row.product?.name}</p>
          <p className="text-xs text-surface-500 dark:text-surface-400">{row.product?.sku}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Movement',
      render: (row) => (
        <Badge variant={getStatusVariant(row.type)}>
          {row.type === 'stock_in' ? 'Stock in' : 'Stock out'}
        </Badge>
      ),
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (row) => formatNumber(row.quantity),
    },
    {
      key: 'supplier',
      label: 'Supplier',
      render: (row) => row.supplier?.company || row.supplier?.name || '--',
    },
    {
      key: 'purchasePrice',
      label: 'Unit Cost',
      render: (row) => (row.purchasePrice ? formatCurrency(row.purchasePrice) : '--'),
    },
    {
      key: 'createdAt',
      label: 'Logged',
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle="Track stock movement, supplier-linked replenishment, and low-stock risk across the store."
      >
        <button className="btn-outline" onClick={() => openMovementModal('stock_out')} type="button">
          <FiArrowDownCircle className="h-4 w-4" />
          Stock out
        </button>
        <button className="btn-primary" onClick={() => openMovementModal('stock_in')} type="button">
          <FiPlus className="h-4 w-4" />
          Stock in
        </button>
      </PageHeader>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="card p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300">
              <FiAlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
                Low stock watchlist
              </h2>
              <p className="text-sm text-surface-500 dark:text-surface-400">
                Restock before service levels drop
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {lowStock.slice(0, 6).map((product) => (
              <div key={product._id} className="rounded-2xl border border-surface-200 p-4 dark:border-surface-700">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-surface-900 dark:text-white">{product.name}</p>
                    <p className="text-sm text-surface-500 dark:text-surface-400">
                      {product.category?.name || 'Uncategorized'}
                    </p>
                  </div>
                  <Badge variant="warning">Needs attention</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-surface-500 dark:text-surface-400">Stock</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-300">
                    {formatNumber(product.stock)} / {formatNumber(product.lowStockThreshold)}
                  </span>
                </div>
              </div>
            ))}
            {lowStock.length === 0 && (
              <div className="rounded-2xl border border-dashed border-surface-300 p-4 text-sm text-surface-500 dark:border-surface-700 dark:text-surface-400">
                All products are above their stock threshold.
              </div>
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-surface-200 p-5 dark:border-surface-700">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300">
                  <FiPackage className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm text-surface-500 dark:text-surface-400">Tracked SKUs</p>
                  <p className="text-2xl font-semibold text-surface-900 dark:text-white">
                    {formatNumber(products.length)}
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-3xl border border-surface-200 p-5 dark:border-surface-700">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-50 text-accent-600 dark:bg-accent-900/20 dark:text-accent-300">
                  <FiArrowUpCircle className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm text-surface-500 dark:text-surface-400">Supplier network</p>
                  <p className="text-2xl font-semibold text-surface-900 dark:text-white">
                    {formatNumber(suppliers.length)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-3xl bg-surface-50 p-5 dark:bg-surface-800/60">
            <h3 className="text-base font-semibold text-surface-900 dark:text-white">
              Stock policy
            </h3>
            <p className="mt-2 text-sm leading-6 text-surface-500 dark:text-surface-400">
              Use stock-in for supplier receipts and manual replenishment. Use stock-out for
              damaged goods, shrinkage, sample issues, or non-billable adjustments.
            </p>
          </div>
        </div>
      </section>

      <DataTable
        columns={columns}
        data={records}
        loading={loading}
        pagination={{ page, totalPages, total }}
        onPageChange={setPage}
        emptyMessage="No inventory movements found"
      />

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={movementType === 'stock_in' ? 'Record stock in' : 'Record stock out'}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Product
            </span>
            <select
              className="input"
              value={form.product}
              onChange={(event) =>
                setForm((current) => ({ ...current, product: event.target.value }))
              }
            >
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product._id} value={product._id}>
                  {product.name} ({product.stock} in stock)
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Quantity
              </span>
              <input
                className="input"
                min="1"
                type="number"
                value={form.quantity}
                onChange={(event) =>
                  setForm((current) => ({ ...current, quantity: event.target.value }))
                }
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                Reference
              </span>
              <input
                className="input"
                value={form.reference}
                onChange={(event) =>
                  setForm((current) => ({ ...current, reference: event.target.value }))
                }
              />
            </label>
          </div>

          {movementType === 'stock_in' && (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                  Supplier
                </span>
                <select
                  className="input"
                  value={form.supplier}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, supplier: event.target.value }))
                  }
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier._id} value={supplier._id}>
                      {supplier.company || supplier.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
                  Purchase price
                </span>
                <input
                  className="input"
                  min="0"
                  step="0.01"
                  type="number"
                  value={form.purchasePrice}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, purchasePrice: event.target.value }))
                  }
                />
              </label>
            </div>
          )}

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Reason
            </span>
            <input
              className="input"
              value={form.reason}
              onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Notes
            </span>
            <textarea
              className="input min-h-[110px]"
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
            />
          </label>

          <div className="flex justify-end gap-3">
            <button className="btn-outline" onClick={closeModal} type="button">
              Cancel
            </button>
            <button className="btn-primary" type="submit">
              {movementType === 'stock_in' ? 'Save stock in' : 'Save stock out'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
