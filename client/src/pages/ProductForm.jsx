/**
 * Product Form Page (Create / Edit)
 * -------------------------------------------------
 * Form with image upload, category select, and all
 * product fields.
 */

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FiSave, FiArrowLeft, FiUpload, FiX } from 'react-icons/fi';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import toast from 'react-hot-toast';

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    name: '',
    sku: '',
    barcode: '',
    description: '',
    category: '',
    costPrice: '',
    sellingPrice: '',
    stock: '',
    reorderLevel: '10',
    unit: 'pcs',
    gstRate: '18',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const catRes = await categoryService.getCategories();
        setCategories(catRes.data.data || catRes.data || []);

        if (isEdit) {
          const { data } = await productService.getProduct(id);
          const p = data.data || data;
          setForm({
            name: p.name || '',
            sku: p.sku || '',
            barcode: p.barcode || '',
            description: p.description || '',
            category: p.category?._id || p.category || '',
            costPrice: p.costPrice || '',
            sellingPrice: p.sellingPrice || p.price || '',
            stock: p.stock || '',
            reorderLevel: p.reorderLevel || '10',
            unit: p.unit || 'pcs',
            gstRate: p.gstRate || '18',
          });
          if (p.image) setImagePreview(`http://localhost:5000${p.image}`);
        }
      } catch {
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.sellingPrice) {
      toast.error('Name and selling price are required');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (val !== '') formData.append(key, val);
      });
      if (imageFile) formData.append('image', imageFile);

      if (isEdit) {
        await productService.updateProduct(id, formData);
        toast.success('Product updated');
      } else {
        await productService.createProduct(formData);
        toast.success('Product created');
      }
      navigate('/products');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in max-w-3xl">
      <PageHeader
        title={isEdit ? 'Edit Product' : 'New Product'}
        subtitle={isEdit ? 'Update product details' : 'Add a new product to your catalog'}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Products', path: '/products' },
          { label: isEdit ? 'Edit' : 'New' },
        ]}
      >
        <button onClick={() => navigate('/products')} className="btn-outline">
          <FiArrowLeft className="h-4 w-4" />
          Back
        </button>
      </PageHeader>

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        {/* Image upload */}
        <div>
          <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
            Product Image
          </label>
          <div className="flex items-center gap-4">
            {imagePreview ? (
              <div className="relative h-24 w-24 rounded-xl overflow-hidden border border-surface-200
                              dark:border-surface-700">
                <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => { setImageFile(null); setImagePreview(null); }}
                  className="absolute top-1 right-1 p-1 rounded-full bg-red-500 text-white"
                >
                  <FiX className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <label className="h-24 w-24 rounded-xl border-2 border-dashed border-surface-300
                                dark:border-surface-600 flex flex-col items-center justify-center
                                cursor-pointer hover:border-primary-500 transition-colors">
                <FiUpload className="h-5 w-5 text-surface-400 mb-1" />
                <span className="text-xs text-surface-400">Upload</span>
                <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
              </label>
            )}
          </div>
        </div>

        {/* Name + SKU */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Product Name *
            </label>
            <input name="name" value={form.name} onChange={handleChange}
                   className="input" placeholder="e.g. Wireless Mouse" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              SKU
            </label>
            <input name="sku" value={form.sku} onChange={handleChange}
                   className="input" placeholder="e.g. WM-001" />
          </div>
        </div>

        {/* Category + Barcode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Category
            </label>
            <select name="category" value={form.category} onChange={handleChange} className="input">
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Barcode
            </label>
            <input name="barcode" value={form.barcode} onChange={handleChange}
                   className="input" placeholder="e.g. 123456789" />
          </div>
        </div>

        {/* Prices */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Cost Price
            </label>
            <input name="costPrice" type="number" value={form.costPrice} onChange={handleChange}
                   className="input" placeholder="0.00" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Selling Price *
            </label>
            <input name="sellingPrice" type="number" value={form.sellingPrice} onChange={handleChange}
                   className="input" placeholder="0.00" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              GST Rate (%)
            </label>
            <select name="gstRate" value={form.gstRate} onChange={handleChange} className="input">
              <option value="0">0%</option>
              <option value="5">5%</option>
              <option value="12">12%</option>
              <option value="18">18%</option>
              <option value="28">28%</option>
            </select>
          </div>
        </div>

        {/* Stock */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Stock
            </label>
            <input name="stock" type="number" value={form.stock} onChange={handleChange}
                   className="input" placeholder="0" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Reorder Level
            </label>
            <input name="reorderLevel" type="number" value={form.reorderLevel} onChange={handleChange}
                   className="input" placeholder="10" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Unit
            </label>
            <select name="unit" value={form.unit} onChange={handleChange} className="input">
              <option value="pcs">Pieces</option>
              <option value="kg">Kilograms</option>
              <option value="ltr">Litres</option>
              <option value="m">Metres</option>
              <option value="box">Box</option>
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
            Description
          </label>
          <textarea name="description" value={form.description} onChange={handleChange}
                    rows={3} className="input resize-none" placeholder="Product description..." />
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate('/products')} className="btn-outline">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? (
              <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            ) : (
              <>
                <FiSave className="h-4 w-4" />
                {isEdit ? 'Update Product' : 'Create Product'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
