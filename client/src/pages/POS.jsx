/**
 * POS / Billing Page
 * -------------------------------------------------
 * Full point-of-sale interface with product grid,
 * search, cart, and checkout flow.
 */

import { useState, useEffect, useRef } from 'react';
import {
  FiSearch,
  FiPlus,
  FiMinus,
  FiTrash2,
  FiShoppingCart,
  FiUser,
  FiCreditCard,
  FiDollarSign,
  FiPrinter,
  FiX,
} from 'react-icons/fi';
import { useReactToPrint } from 'react-to-print';
import productService from '../../services/productService';
import customerService from '../../services/customerService';
import saleService from '../../services/saleService';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

export default function POS() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [processing, setProcessing] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const receiptRef = useRef(null);

  const handlePrint = useReactToPrint({ contentRef: receiptRef });

  // Fetch products + customers
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, custRes] = await Promise.all([
          productService.getProducts({ limit: 200 }),
          customerService.getCustomers({ limit: 200 }),
        ]);
        const prods = prodRes.data.data || prodRes.data.products || prodRes.data || [];
        setProducts(Array.isArray(prods) ? prods : []);
        setFilteredProducts(Array.isArray(prods) ? prods : []);
        const custs = custRes.data.data || custRes.data.customers || custRes.data || [];
        setCustomers(Array.isArray(custs) ? custs : []);
      } catch {
        toast.error('Failed to load POS data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filter products on search
  useEffect(() => {
    if (!search.trim()) {
      setFilteredProducts(products);
    } else {
      const q = search.toLowerCase();
      setFilteredProducts(
        products.filter(
          (p) =>
            p.name?.toLowerCase().includes(q) ||
            p.sku?.toLowerCase().includes(q) ||
            p.barcode?.toLowerCase().includes(q)
        )
      );
    }
  }, [search, products]);

  // Cart helpers
  const addToCart = (product) => {
    setCart((prev) => {
      const exists = prev.find((item) => item._id === product._id);
      if (exists) {
        if (exists.quantity >= (product.stock || 999)) {
          toast.error('Not enough stock');
          return prev;
        }
        return prev.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item._id === id
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item._id !== id));
  };

  const clearCart = () => setCart([]);

  // Totals
  const subtotal = cart.reduce(
    (sum, item) => sum + (item.sellingPrice || item.price || 0) * item.quantity,
    0
  );
  const taxRate = 0.18; // 18% GST
  const taxAmount = subtotal * taxRate;
  const total = subtotal + taxAmount;
  const change = amountPaid ? parseFloat(amountPaid) - total : 0;

  // Checkout
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    setProcessing(true);
    try {
      const saleData = {
        items: cart.map((item) => ({
          product: item._id,
          quantity: item.quantity,
          price: item.sellingPrice || item.price || 0,
        })),
        customer: selectedCustomer?._id,
        paymentMethod,
        subtotal,
        tax: taxAmount,
        total,
        amountPaid: paymentMethod === 'cash' ? parseFloat(amountPaid) || total : total,
      };

      const { data } = await saleService.createSale(saleData);
      setLastSale(data.data || data);
      toast.success('Sale completed!');
      setCart([]);
      setSelectedCustomer(null);
      setCheckoutOpen(false);
      setAmountPaid('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process sale');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="flex flex-col lg:flex-row gap-5 h-[calc(100vh-7rem)] animate-fade-in">
      {/* ============ LEFT: Product Grid ============ */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Search */}
        <div className="relative mb-4">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5
                               text-surface-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name, SKU, or barcode..."
            className="input pl-10"
          />
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3
                        content-start">
          {filteredProducts.map((product) => (
            <button
              key={product._id}
              onClick={() => addToCart(product)}
              className="card-hover p-4 text-left group flex flex-col"
            >
              {/* Product image placeholder */}
              <div className="h-20 w-full rounded-lg bg-surface-100 dark:bg-surface-700
                              flex items-center justify-center mb-3 overflow-hidden">
                {product.image ? (
                  <img
                    src={`http://localhost:5000${product.image}`}
                    alt={product.name}
                    className="h-full w-full object-cover rounded-lg"
                  />
                ) : (
                  <span className="text-2xl">📦</span>
                )}
              </div>
              <h4 className="text-sm font-medium text-surface-800 dark:text-surface-200
                             truncate mb-1">
                {product.name}
              </h4>
              <div className="flex items-center justify-between mt-auto">
                <span className="text-sm font-bold text-primary-600 dark:text-primary-400">
                  ₹{(product.sellingPrice || product.price || 0).toLocaleString()}
                </span>
                <span className="text-xs text-surface-400">
                  Stock: {product.stock ?? '∞'}
                </span>
              </div>
            </button>
          ))}

          {filteredProducts.length === 0 && (
            <div className="col-span-full py-12 text-center text-surface-400">
              No products found
            </div>
          )}
        </div>
      </div>

      {/* ============ RIGHT: Cart ============ */}
      <div className="w-full lg:w-96 flex flex-col card">
        {/* Cart Header */}
        <div className="flex items-center justify-between p-4 border-b border-surface-200
                        dark:border-surface-700">
          <div className="flex items-center gap-2">
            <FiShoppingCart className="h-5 w-5 text-primary-600 dark:text-primary-400" />
            <h2 className="font-semibold text-surface-900 dark:text-white">
              Cart ({cart.length})
            </h2>
          </div>
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-red-500 hover:text-red-600 font-medium transition-colors"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Customer Selector */}
        <div className="p-4 border-b border-surface-200 dark:border-surface-700">
          <label className="text-xs font-medium text-surface-500 dark:text-surface-400 mb-1.5 block">
            Customer (optional)
          </label>
          <select
            value={selectedCustomer?._id || ''}
            onChange={(e) => {
              const cust = customers.find((c) => c._id === e.target.value);
              setSelectedCustomer(cust || null);
            }}
            className="input text-sm"
          >
            <option value="">Walk-in Customer</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} — {c.phone || c.email}
              </option>
            ))}
          </select>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-surface-400">
              <FiShoppingCart className="h-10 w-10 mb-3 opacity-40" />
              <p className="text-sm">Cart is empty</p>
              <p className="text-xs mt-1">Click products to add them</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item._id}
                className="flex items-center gap-3 p-3 rounded-lg bg-surface-50
                           dark:bg-surface-800/50"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-surface-800 dark:text-surface-200 truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-surface-500 dark:text-surface-400">
                    ₹{(item.sellingPrice || item.price || 0).toLocaleString()} each
                  </p>
                </div>

                {/* Quantity controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateQuantity(item._id, -1)}
                    className="h-7 w-7 rounded-md bg-surface-200 dark:bg-surface-700
                               flex items-center justify-center hover:bg-surface-300
                               dark:hover:bg-surface-600 transition-colors"
                  >
                    <FiMinus className="h-3 w-3" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold
                                   text-surface-800 dark:text-surface-200">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item._id, 1)}
                    className="h-7 w-7 rounded-md bg-surface-200 dark:bg-surface-700
                               flex items-center justify-center hover:bg-surface-300
                               dark:hover:bg-surface-600 transition-colors"
                  >
                    <FiPlus className="h-3 w-3" />
                  </button>
                </div>

                {/* Item total */}
                <span className="text-sm font-bold text-surface-800 dark:text-surface-200 w-16
                                 text-right">
                  ₹{((item.sellingPrice || item.price || 0) * item.quantity).toLocaleString()}
                </span>

                {/* Remove */}
                <button
                  onClick={() => removeFromCart(item._id)}
                  className="p-1 text-red-400 hover:text-red-600 transition-colors"
                >
                  <FiTrash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Totals + Checkout */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-surface-200 dark:border-surface-700 space-y-3">
            <div className="flex justify-between text-sm text-surface-600 dark:text-surface-400">
              <span>Subtotal</span>
              <span>₹{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm text-surface-600 dark:text-surface-400">
              <span>GST (18%)</span>
              <span>₹{taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-surface-900
                            dark:text-white pt-2 border-t border-surface-200 dark:border-surface-700">
              <span>Total</span>
              <span>₹{total.toFixed(2)}</span>
            </div>

            <button
              onClick={() => setCheckoutOpen(true)}
              className="btn-accent w-full py-3 text-base mt-2"
            >
              <FiCreditCard className="h-5 w-5" />
              Checkout
            </button>
          </div>
        )}
      </div>

      {/* ============ Checkout Modal ============ */}
      <Modal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Complete Sale"
        size="sm"
      >
        <div className="space-y-5">
          {/* Total display */}
          <div className="text-center p-4 rounded-xl bg-primary-50 dark:bg-primary-900/20">
            <p className="text-sm text-surface-500 dark:text-surface-400">Total Amount</p>
            <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">
              ₹{total.toFixed(2)}
            </p>
          </div>

          {/* Payment method */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['cash', 'card', 'upi'].map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  className={`p-3 rounded-lg text-sm font-medium border transition-all
                    ${paymentMethod === method
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                      : 'border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-400 hover:border-surface-300'
                    }`}
                >
                  {method === 'cash' && '💵'}
                  {method === 'card' && '💳'}
                  {method === 'upi' && '📱'}
                  <span className="block mt-1 capitalize">{method}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Cash amount */}
          {paymentMethod === 'cash' && (
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                Amount Received
              </label>
              <div className="relative">
                <FiDollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4
                                         text-surface-400" />
                <input
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder={total.toFixed(2)}
                  className="input pl-10"
                />
              </div>
              {change > 0 && (
                <p className="mt-2 text-sm text-accent-600 dark:text-accent-400 font-medium">
                  Change: ₹{change.toFixed(2)}
                </p>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setCheckoutOpen(false)}
              className="btn-outline flex-1"
            >
              Cancel
            </button>
            <button
              onClick={handleCheckout}
              disabled={processing || (paymentMethod === 'cash' && parseFloat(amountPaid) < total && amountPaid !== '')}
              className="btn-accent flex-1"
            >
              {processing ? (
                <div className="h-5 w-5 rounded-full border-2 border-white/30
                                border-t-white animate-spin" />
              ) : (
                'Complete Sale'
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* ============ Hidden Receipt for Printing ============ */}
      <div className="hidden">
        <div ref={receiptRef} className="print-area p-4">
          <div className="receipt-header">
            <h2 className="text-lg font-bold">Smart Cloud POS</h2>
            <p className="text-xs">Thank you for your purchase!</p>
            <p className="text-xs">{new Date().toLocaleString()}</p>
          </div>
          <div className="receipt-items mt-3">
            {cart.map((item) => (
              <div key={item._id} className="flex justify-between text-xs py-1">
                <span>
                  {item.name} x{item.quantity}
                </span>
                <span>₹{((item.sellingPrice || item.price || 0) * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="receipt-total mt-2 pt-2 border-t border-dashed">
            <div className="flex justify-between text-xs">
              <span>Subtotal:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span>GST (18%):</span>
              <span>₹{taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm mt-1">
              <span>Total:</span>
              <span>₹{total.toFixed(2)}</span>
            </div>
          </div>
          <div className="receipt-footer mt-3 text-xs text-center">
            <p>Thank you for shopping with us!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
