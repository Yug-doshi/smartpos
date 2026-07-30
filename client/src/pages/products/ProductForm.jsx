import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  FiSave,
  FiX,
  FiUpload,
  FiImage,
  FiPackage,
  FiArrowLeft,
  FiTrash2,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';

const GST_RATES = [
  { value: 0, label: '0% (Exempt)' },
  { value: 5, label: '5%' },
  { value: 12, label: '12%' },
  { value: 18, label: '18%' },
  { value: 28, label: '28%' },
];

const ProductForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditing);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    description: '',
    category: '',
    price: '',
    costPrice: '',
    gstRate: 18,
    stock: '',
    lowStockThreshold: '10',
    unit: 'pcs',
  });

  // Fetch categories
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

  // Fetch product if editing
  useEffect(() => {
    if (isEditing) {
      const fetchProduct = async () => {
        try {
          setFetching(true);
          const res = await productService.getProduct(id);
          const product = res.data?.data || res.data;
          setFormData({
            name: product.name || '',
            sku: product.sku || '',
            barcode: product.barcode || '',
            description: product.description || '',
            category: product.category?._id || product.category || '',
            price: product.price?.toString() || '',
            costPrice: product.costPrice?.toString() || '',
            gstRate: product.gstRate ?? 18,
            stock: product.stock?.toString() || product.quantity?.toString() || '',
            lowStockThreshold: product.lowStockThreshold?.toString() || product.minStock?.toString() || '10',
            unit: product.unit || 'pcs',
          });
          if (product.image) {
            setImagePreview(product.image);
          }
        } catch (error) {
          toast.error('Failed to load product details');
          navigate('/products');
        } finally {
          setFetching(false);
        }
      };
      fetchProduct();
    }
  }, [id, isEditing, navigate]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Handle image upload
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        toast.error('Please upload an image file');
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // Remove image
  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  // Validate form
  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Product name is required';
    if (!formData.price || parseFloat(formData.price) <= 0) newErrors.price = 'Valid price is required';
    if (!formData.category) newErrors.category = 'Category is required';
    if (formData.costPrice && parseFloat(formData.costPrice) < 0) newErrors.costPrice = 'Cost price cannot be negative';
    if (formData.stock && parseInt(formData.stock) < 0) newErrors.stock = 'Stock cannot be negative';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix the errors below');
      return;
    }

    setLoading(true);
    try {
      const submitData = new FormData();
      Object.keys(formData).forEach((key) => {
        if (formData[key] !== '' && formData[key] !== undefined) {
          submitData.append(key, formData[key]);
        }
      });
      if (imageFile) {
        submitData.append('image', imageFile);
      }

      if (isEditing) {
        await productService.updateProduct(id, submitData);
        toast.success('Product updated successfully');
      } else {
        await productService.createProduct(submitData);
        toast.success('Product created successfully');
      }
      navigate('/products');
    } catch (error) {
      const message = error.response?.data?.message || `Failed to ${isEditing ? 'update' : 'create'} product`;
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Edit Product' : 'Add New Product'}
        subtitle={isEditing ? 'Update product details' : 'Add a new product to your catalog'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Products', to: '/products' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      >
        <button
          onClick={() => navigate('/products')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-surface-700 dark:text-surface-300 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl hover:bg-surface-50 dark:hover:bg-surface-700 transition-all duration-200"
        >
          <FiArrowLeft className="w-4 h-4" />
          Back to Products
        </button>
      </PageHeader>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Main Details (2 columns span) ───────────────────── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-6">
              <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-5">
                Basic Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Product Name - full width */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g., Wireless Bluetooth Headphones"
                    className={`w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 ${
                      errors.name
                        ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-900'
                        : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500'
                    }`}
                  />
                  {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name}</p>}
                </div>

                {/* SKU */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    SKU
                  </label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleChange}
                    placeholder="e.g., WBH-001"
                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500"
                  />
                </div>

                {/* Barcode */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Barcode
                  </label>
                  <input
                    type="text"
                    name="barcode"
                    value={formData.barcode}
                    onChange={handleChange}
                    placeholder="e.g., 1234567890123"
                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500"
                  />
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={4}
                    placeholder="Brief description of the product..."
                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 resize-none"
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className={`w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white transition-all duration-200 focus:outline-none focus:ring-2 cursor-pointer ${
                      errors.category
                        ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-900'
                        : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500'
                    }`}
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.category && <p className="mt-1 text-sm text-red-500">{errors.category}</p>}
                </div>

                {/* Unit */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Unit
                  </label>
                  <select
                    name="unit"
                    value={formData.unit}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 cursor-pointer"
                  >
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="g">Grams (g)</option>
                    <option value="l">Liters (l)</option>
                    <option value="ml">Milliliters (ml)</option>
                    <option value="m">Meters (m)</option>
                    <option value="box">Box</option>
                    <option value="pack">Pack</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Pricing */}
            <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-6">
              <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-5">
                Pricing & Tax
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {/* Selling Price */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Selling Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-500 font-medium">
                      ₹
                    </span>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      className={`w-full pl-8 pr-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 ${
                        errors.price
                          ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-900'
                          : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500'
                      }`}
                    />
                  </div>
                  {errors.price && <p className="mt-1 text-sm text-red-500">{errors.price}</p>}
                </div>

                {/* Cost Price */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Cost Price (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-500 font-medium">
                      ₹
                    </span>
                    <input
                      type="number"
                      name="costPrice"
                      value={formData.costPrice}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      className={`w-full pl-8 pr-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 ${
                        errors.costPrice
                          ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-900'
                          : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500'
                      }`}
                    />
                  </div>
                  {errors.costPrice && <p className="mt-1 text-sm text-red-500">{errors.costPrice}</p>}
                </div>

                {/* GST Rate */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    GST Rate
                  </label>
                  <select
                    name="gstRate"
                    value={formData.gstRate}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500 cursor-pointer"
                  >
                    {GST_RATES.map((rate) => (
                      <option key={rate.value} value={rate.value}>
                        {rate.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Margin indicator */}
              {formData.price && formData.costPrice && (
                <div className="mt-4 p-3 bg-accent-50 dark:bg-accent-900/20 rounded-lg border border-accent-200 dark:border-accent-800">
                  <p className="text-sm text-accent-700 dark:text-accent-400">
                    <span className="font-medium">Profit Margin: </span>
                    ₹{(parseFloat(formData.price) - parseFloat(formData.costPrice)).toLocaleString('en-IN')} (
                    {(
                      ((parseFloat(formData.price) - parseFloat(formData.costPrice)) /
                        parseFloat(formData.price)) *
                      100
                    ).toFixed(1)}
                    %)
                  </p>
                </div>
              )}
            </div>

            {/* Inventory */}
            <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-6">
              <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-5">
                Inventory
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Stock */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Current Stock
                  </label>
                  <input
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleChange}
                    min="0"
                    placeholder="0"
                    className={`w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 ${
                      errors.stock
                        ? 'border-red-400 focus:ring-red-200 dark:focus:ring-red-900'
                        : 'border-surface-200 dark:border-surface-600 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500'
                    }`}
                  />
                  {errors.stock && <p className="mt-1 text-sm text-red-500">{errors.stock}</p>}
                </div>

                {/* Low Stock Threshold */}
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                    Low Stock Threshold
                  </label>
                  <input
                    type="number"
                    name="lowStockThreshold"
                    value={formData.lowStockThreshold}
                    onChange={handleChange}
                    min="0"
                    placeholder="10"
                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-surface-900 dark:text-white placeholder-surface-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-900 focus:border-primary-500"
                  />
                  <p className="mt-1 text-xs text-surface-400 dark:text-surface-500">
                    You&apos;ll receive alerts when stock drops below this level
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Sidebar (Image & Actions) ──────────────────────── */}
          <div className="space-y-6">
            {/* Image Upload */}
            <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-6">
              <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">
                Product Image
              </h3>
              {imagePreview ? (
                <div className="relative group">
                  <img
                    src={imagePreview}
                    alt="Product preview"
                    className="w-full h-52 object-cover rounded-lg border border-surface-200 dark:border-surface-600"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-3">
                    <label className="p-2 bg-white/90 rounded-lg cursor-pointer hover:bg-white transition-colors">
                      <FiUpload className="w-5 h-5 text-surface-700" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={removeImage}
                      className="p-2 bg-white/90 rounded-lg hover:bg-white transition-colors"
                    >
                      <FiTrash2 className="w-5 h-5 text-red-600" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-52 border-2 border-dashed border-surface-300 dark:border-surface-600 rounded-lg cursor-pointer hover:border-primary-400 dark:hover:border-primary-600 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all duration-200">
                  <FiImage className="w-10 h-10 text-surface-400 dark:text-surface-500 mb-3" />
                  <p className="text-sm font-medium text-surface-600 dark:text-surface-400">
                    Click to upload
                  </p>
                  <p className="text-xs text-surface-400 dark:text-surface-500 mt-1">
                    PNG, JPG, WEBP up to 5MB
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Action Buttons */}
            <div className="bg-white dark:bg-surface-800 rounded-xl shadow-card border border-surface-200 dark:border-surface-700 p-6 space-y-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white font-semibold rounded-xl shadow-soft hover:shadow-glow transition-all duration-200 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {isEditing ? 'Updating...' : 'Creating...'}
                  </>
                ) : (
                  <>
                    <FiSave className="w-4 h-4" />
                    {isEditing ? 'Update Product' : 'Create Product'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="w-full flex items-center justify-center gap-2 py-3 text-surface-700 dark:text-surface-300 bg-surface-100 dark:bg-surface-700 hover:bg-surface-200 dark:hover:bg-surface-600 font-semibold rounded-xl transition-all duration-200"
              >
                <FiX className="w-4 h-4" />
                Cancel
              </button>
            </div>

            {/* Summary - visible when editing */}
            {isEditing && (
              <div className="bg-surface-50 dark:bg-surface-850 rounded-xl border border-surface-200 dark:border-surface-700 p-5">
                <h4 className="text-sm font-semibold text-surface-700 dark:text-surface-300 mb-3">
                  Quick Summary
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-surface-500 dark:text-surface-400">Selling Price</span>
                    <span className="font-medium text-surface-900 dark:text-white">
                      ₹{Number(formData.price || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-surface-500 dark:text-surface-400">GST Rate</span>
                    <span className="font-medium text-surface-900 dark:text-white">
                      {formData.gstRate}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-surface-500 dark:text-surface-400">Stock</span>
                    <span className="font-medium text-surface-900 dark:text-white">
                      {formData.stock || 0} {formData.unit}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};

export default ProductForm;
