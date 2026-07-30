import { useEffect, useMemo, useRef, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiHash,
  FiCreditCard,
  FiDollarSign,
  FiFileText,
  FiMinus,
  FiPlus,
  FiPrinter,
  FiSearch,
  FiShoppingBag,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import toast from 'react-hot-toast';

import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import customerService from '../../services/customerService';
import productService from '../../services/productService';
import saleService from '../../services/saleService';
import { PAYMENT_METHODS } from '../../lib/constants';
import { formatCurrency, formatNumber } from '../../lib/formatters';

const emptyPayment = () => [{ method: 'cash', amount: '' }];

export default function POSPage() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [payments, setPayments] = useState(emptyPayment);
  const [saleNotes, setSaleNotes] = useState('');
  const [discountOpen, setDiscountOpen] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const receiptRef = useRef(null);

  const handlePrint = useReactToPrint({ contentRef: receiptRef });

  const loadData = async () => {
    try {
      setLoading(true);
      const [productResponse, customerResponse] = await Promise.all([
        productService.getProducts({ limit: 250, isActive: true }),
        customerService.getCustomers({ limit: 250 }),
      ]);

      setProducts(productResponse.data?.data || []);
      setCustomers(customerResponse.data?.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load POS data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;

    return products.filter(
      (product) =>
        product.name?.toLowerCase().includes(query) ||
        product.sku?.toLowerCase().includes(query) ||
        product.barcode?.toLowerCase().includes(query)
    );
  }, [products, search]);

  const cartSummary = useMemo(() => {
    const subtotal = cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const totalDiscount = cart.reduce(
      (sum, item) => sum + Number(item.discount || 0),
      0
    );
    const totalGst = cart.reduce((sum, item) => {
      const taxableAmount = item.price * item.quantity - Number(item.discount || 0);
      return sum + (taxableAmount * item.gstRate) / 100;
    }, 0);
    const grandTotal = subtotal + totalGst - totalDiscount;

    return { subtotal, totalDiscount, totalGst, grandTotal };
  }, [cart]);

  const paymentTotal = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const selectedCustomer = customers.find((customer) => customer._id === customerId);

  const addProduct = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item._id === product._id);

      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.error('Not enough stock for that product.');
          return current;
        }

        return current.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      if (product.stock <= 0) {
        toast.error('This product is out of stock.');
        return current;
      }

      return [
        ...current,
        {
          _id: product._id,
          name: product.name,
          sku: product.sku,
          barcode: product.barcode,
          price: product.price,
          gstRate: product.gstRate || 0,
          stock: product.stock,
          quantity: 1,
          discount: 0,
          image: product.images?.[0]?.url || '',
        },
      ];
    });
  };

  const addByBarcode = () => {
    const product = products.find((item) => item.barcode === barcode.trim());
    if (!product) {
      toast.error('No product found for that barcode.');
      return;
    }
    addProduct(product);
    setBarcode('');
  };

  const updateQuantity = (id, delta) => {
    setCart((current) =>
      current
        .map((item) => {
          if (item._id !== id) return item;
          const quantity = Math.max(1, item.quantity + delta);
          return quantity > item.stock ? item : { ...item, quantity };
        })
        .filter(Boolean)
    );
  };

  const updateItemDiscount = (id, value) => {
    setCart((current) =>
      current.map((item) =>
        item._id === id ? { ...item, discount: Number(value || 0) } : item
      )
    );
  };

  const removeItem = (id) => {
    setCart((current) => current.filter((item) => item._id !== id));
  };

  const resetCheckout = () => {
    setCheckoutOpen(false);
    setPayments(emptyPayment());
    setSaleNotes('');
  };

  const handleSale = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty.');
      return;
    }

    if (Math.abs(paymentTotal - cartSummary.grandTotal) > 0.01) {
      toast.error('Payment total must match the grand total.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        items: cart.map((item) => ({
          product: item._id,
          quantity: item.quantity,
          price: item.price,
          discount: Number(item.discount || 0),
        })),
        customer: customerId || undefined,
        payments: payments.map((payment) => ({
          method: payment.method,
          amount: Number(payment.amount),
          reference: payment.reference || undefined,
        })),
        notes: saleNotes || undefined,
      };

      const response = await saleService.createSale(payload);
      setLastSale(response.data?.data || response.data);
      toast.success('Sale completed successfully.');
      setCart([]);
      setCustomerId('');
      resetCheckout();
      setTimeout(() => handlePrint?.(), 200);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to complete sale.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Point of Sale"
        subtitle="Fast billing, barcode search, split payments, GST calculations, and printable receipts."
      >
        <button className="btn-outline" onClick={() => setDiscountOpen(true)} type="button">
          <FiFileText className="h-4 w-4" />
          Receipt preview
        </button>
      </PageHeader>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <div className="card p-4">
            <div className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr_auto]">
              <label className="relative block">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                <input
                  className="input pl-10"
                  placeholder="Search product name, SKU, or barcode"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <label className="relative block">
                <FiHash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                <input
                  className="input pl-10"
                  placeholder="Scan or type barcode"
                  value={barcode}
                  onChange={(event) => setBarcode(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addByBarcode();
                    }
                  }}
                />
              </label>

              <button className="btn-primary" onClick={addByBarcode} type="button">
                Add item
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <button
                key={product._id}
                className="card-hover overflow-hidden text-left"
                onClick={() => addProduct(product)}
                type="button"
              >
                <div className="relative h-36 bg-surface-100 dark:bg-surface-800">
                  {product.images?.[0]?.url ? (
                    <img
                      alt={product.name}
                      className="h-full w-full object-cover"
                      src={product.images[0].url}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl text-surface-400">
                      <FiShoppingBag />
                    </div>
                  )}
                  {product.stock <= product.lowStockThreshold && (
                    <div className="absolute left-3 top-3">
                      <Badge variant="warning">Low stock</Badge>
                    </div>
                  )}
                </div>
                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-medium text-surface-900 dark:text-white">
                        {product.name}
                      </h3>
                      <p className="text-xs text-surface-500 dark:text-surface-400">
                        {product.sku}
                      </p>
                    </div>
                    <span className="font-semibold text-primary-600 dark:text-primary-300">
                      {formatCurrency(product.price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-surface-500 dark:text-surface-400">
                    <span>Stock {formatNumber(product.stock)}</span>
                    <span>GST {product.gstRate}%</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="card flex h-fit flex-col overflow-hidden">
          <div className="border-b border-surface-200 px-5 py-4 dark:border-surface-700">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
                  Current bill
                </h2>
                <p className="text-sm text-surface-500 dark:text-surface-400">
                  {cart.length} item(s) in cart
                </p>
              </div>
              <button
                className="btn-ghost"
                disabled={cart.length === 0}
                onClick={() => setCart([])}
                type="button"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 p-5">
            <label className="block">
              <span className="mb-2 block text-xs font-medium text-surface-500 dark:text-surface-400">
                Customer
              </span>
              <select
                className="input"
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
              >
                <option value="">Walk-in customer</option>
                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name} {customer.phone ? `- ${customer.phone}` : ''}
                  </option>
                ))}
              </select>
            </label>

            {cart.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-surface-300 p-8 text-center text-sm text-surface-500 dark:border-surface-700 dark:text-surface-400">
                Tap products to add them to the cart.
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => {
                  const lineTotal = item.price * item.quantity - Number(item.discount || 0);

                  return (
                    <div
                      key={item._id}
                      className="rounded-3xl border border-surface-200 p-4 dark:border-surface-700"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-medium text-surface-900 dark:text-white">
                            {item.name}
                          </h3>
                          <p className="text-xs text-surface-500 dark:text-surface-400">
                            {formatCurrency(item.price)} each
                          </p>
                        </div>
                        <button
                          className="text-surface-400 transition hover:text-red-500"
                          onClick={() => removeItem(item._id)}
                          type="button"
                        >
                          <FiX className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-3">
                        <button
                          className="btn-outline h-9 w-9 p-0"
                          onClick={() => updateQuantity(item._id, -1)}
                          type="button"
                        >
                          <FiMinus className="h-4 w-4" />
                        </button>
                        <div className="text-center">
                          <p className="text-sm font-semibold text-surface-900 dark:text-white">
                            {formatNumber(item.quantity)}
                          </p>
                          <p className="text-xs text-surface-500 dark:text-surface-400">Qty</p>
                        </div>
                        <button
                          className="btn-outline h-9 w-9 p-0"
                          onClick={() => updateQuantity(item._id, 1)}
                          type="button"
                        >
                          <FiPlus className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1 block text-xs text-surface-500 dark:text-surface-400">
                            Discount
                          </span>
                          <input
                            className="input"
                            min="0"
                            step="0.01"
                            type="number"
                            value={item.discount}
                            onChange={(event) =>
                              updateItemDiscount(item._id, event.target.value)
                            }
                          />
                        </label>
                        <div className="rounded-2xl bg-surface-50 px-4 py-3 dark:bg-surface-800/60">
                          <p className="text-xs text-surface-500 dark:text-surface-400">
                            Line total
                          </p>
                          <p className="mt-1 font-semibold text-surface-900 dark:text-white">
                            {formatCurrency(lineTotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-surface-200 p-5 dark:border-surface-700">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-surface-500 dark:text-surface-400">
                <span>Subtotal</span>
                <span>{formatCurrency(cartSummary.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-surface-500 dark:text-surface-400">
                <span>Discount</span>
                <span>{formatCurrency(cartSummary.totalDiscount)}</span>
              </div>
              <div className="flex items-center justify-between text-surface-500 dark:text-surface-400">
                <span>GST</span>
                <span>{formatCurrency(cartSummary.totalGst)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-surface-200 pt-2 text-base font-semibold text-surface-900 dark:border-surface-700 dark:text-white">
                <span>Grand total</span>
                <span>{formatCurrency(cartSummary.grandTotal)}</span>
              </div>
            </div>

            <button
              className="btn-primary mt-5 w-full"
              disabled={cart.length === 0}
              onClick={() => {
                setPayments([{ method: 'cash', amount: cartSummary.grandTotal.toFixed(2) }]);
                setCheckoutOpen(true);
              }}
              type="button"
            >
              <FiCreditCard className="h-4 w-4" />
              Checkout
            </button>
          </div>
        </div>
      </section>

      <Modal
        isOpen={checkoutOpen}
        onClose={resetCheckout}
        size="lg"
        title="Complete sale"
      >
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-3xl bg-primary-50 p-5 dark:bg-primary-900/20">
              <p className="text-xs uppercase tracking-wider text-primary-600 dark:text-primary-300">
                Grand total
              </p>
              <p className="mt-2 text-2xl font-semibold text-primary-700 dark:text-primary-200">
                {formatCurrency(cartSummary.grandTotal)}
              </p>
            </div>
            <div className="rounded-3xl bg-surface-50 p-5 dark:bg-surface-800/60">
              <p className="text-xs uppercase tracking-wider text-surface-500 dark:text-surface-400">
                Payment total
              </p>
              <p className="mt-2 text-2xl font-semibold text-surface-900 dark:text-white">
                {formatCurrency(paymentTotal)}
              </p>
            </div>
            <div className="rounded-3xl bg-accent-50 p-5 dark:bg-accent-900/20">
              <p className="text-xs uppercase tracking-wider text-accent-600 dark:text-accent-300">
                Balance
              </p>
              <p className="mt-2 text-2xl font-semibold text-accent-700 dark:text-accent-200">
                {formatCurrency(paymentTotal - cartSummary.grandTotal)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-surface-900 dark:text-white">
                Split payment
              </h3>
              <button
                className="btn-outline"
                onClick={() =>
                  setPayments((current) => [
                    ...current,
                    { method: 'card', amount: '' },
                  ])
                }
                type="button"
              >
                Add payment line
              </button>
            </div>

            {payments.map((payment, index) => (
              <div
                key={`${payment.method}-${index}`}
                className="grid gap-3 rounded-3xl border border-surface-200 p-4 md:grid-cols-[1fr_1fr_auto] dark:border-surface-700"
              >
                <select
                  className="input"
                  value={payment.method}
                  onChange={(event) =>
                    setPayments((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, method: event.target.value }
                          : item
                      )
                    )
                  }
                >
                  {PAYMENT_METHODS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  min="0"
                  step="0.01"
                  type="number"
                  value={payment.amount}
                  onChange={(event) =>
                    setPayments((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, amount: event.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="Amount"
                />
                <button
                  className="btn-danger px-3 py-2"
                  disabled={payments.length === 1}
                  onClick={() =>
                    setPayments((current) => current.filter((_, itemIndex) => itemIndex !== index))
                  }
                  type="button"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Notes
            </span>
            <textarea
              className="input min-h-[100px]"
              value={saleNotes}
              onChange={(event) => setSaleNotes(event.target.value)}
            />
          </label>

          <div className="flex justify-end gap-3">
            <button className="btn-outline" onClick={resetCheckout} type="button">
              Cancel
            </button>
            <button className="btn-primary" disabled={submitting} onClick={handleSale} type="button">
              {submitting ? 'Processing...' : 'Complete sale'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={discountOpen}
        onClose={() => setDiscountOpen(false)}
        size="md"
        title="Receipt preview"
      >
        <div className="space-y-4">
          <p className="text-sm text-surface-500 dark:text-surface-400">
            The printable receipt will use the latest completed sale.
          </p>
          <button className="btn-primary w-full" onClick={() => handlePrint?.()} type="button">
            <FiPrinter className="h-4 w-4" />
            Print receipt
          </button>
        </div>
      </Modal>

      <div className="hidden">
        <div ref={receiptRef} className="print-area">
          <div className="receipt-header">
            <h2>Smart Cloud POS</h2>
            <p>{new Date().toLocaleString('en-IN')}</p>
          </div>

          <div className="receipt-items">
            {(lastSale?.items || cart).map((item) => (
              <div key={item._id || item.product} className="flex justify-between">
                <span>
                  {item.name || item.productName} x{item.quantity}
                </span>
                <span>{formatCurrency((item.price || 0) * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="receipt-total">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(lastSale?.subtotal || cartSummary.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST</span>
              <span>{formatCurrency(lastSale?.totalGst || cartSummary.totalGst)}</span>
            </div>
            <div className="flex justify-between">
              <span>Discount</span>
              <span>{formatCurrency(lastSale?.totalDiscount || cartSummary.totalDiscount)}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatCurrency(lastSale?.grandTotal || cartSummary.grandTotal)}</span>
            </div>
          </div>

          <div className="receipt-footer">
            <p>Thank you for shopping with us.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
