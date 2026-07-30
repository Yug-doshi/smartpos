/**
 * Product Model
 * Represents items available for sale in the POS system.
 * Includes pricing with Indian GST rates, stock tracking, and image support.
 */
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a product name'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    sku: {
      type: String,
      required: [true, 'Please provide a SKU'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    barcode: {
      type: String,
      unique: true,
      sparse: true, // Allows multiple null values while keeping uniqueness for non-null
      trim: true,
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Please provide a category'],
    },
    price: {
      type: Number,
      required: [true, 'Please provide a price'],
      min: [0, 'Price cannot be negative'],
    },
    costPrice: {
      type: Number,
      required: [true, 'Please provide a cost price'],
      min: [0, 'Cost price cannot be negative'],
    },
    gstRate: {
      type: Number,
      default: 18,
      enum: {
        values: [0, 5, 12, 18, 28],
        message: 'GST rate must be 0, 5, 12, 18, or 28',
      },
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    lowStockThreshold: {
      type: Number,
      default: 10,
      min: [0, 'Low stock threshold cannot be negative'],
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String }, // Cloudinary public_id for deletion
      },
    ],
    unit: {
      type: String,
      default: 'pcs',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },   // Include virtuals when converting to JSON
    toObject: { virtuals: true }, // Include virtuals when converting to Object
  }
);

/**
 * Virtual: Calculate GST amount based on price and GST rate.
 * e.g. price=1000, gstRate=18 → gstAmount=180
 */
productSchema.virtual('gstAmount').get(function () {
  return (this.price * this.gstRate) / 100;
});

/**
 * Virtual: Calculate the price inclusive of GST.
 * e.g. price=1000, gstRate=18 → priceWithGst=1180
 */
productSchema.virtual('priceWithGst').get(function () {
  return this.price + (this.price * this.gstRate) / 100;
});

// Index for common queries
productSchema.index({ name: 'text', sku: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ isActive: 1 });

module.exports = mongoose.model('Product', productSchema);
