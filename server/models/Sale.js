/**
 * Sale Model
 * Represents a completed sales transaction.
 * Stores line items with individual GST calculations, payment methods,
 * and links to customer and cashier.
 */
const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
        },
        productName: {
          type: String,
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: [1, 'Quantity must be at least 1'],
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        costPrice: {
          type: Number,
          default: 0,
          min: 0,
        },
        gstRate: {
          type: Number,
          default: 18,
        },
        gstAmount: {
          type: Number,
          default: 0,
        },
        discount: {
          type: Number,
          default: 0,
          min: 0,
        },
        total: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    totalGst: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    payments: [
      {
        method: {
          type: String,
          enum: {
            values: ['cash', 'card', 'upi'],
            message: 'Payment method must be cash, card, or upi',
          },
          required: true,
        },
        amount: {
          type: Number,
          required: true,
          min: 0,
        },
        reference: {
          type: String, // Transaction reference for card/UPI payments
          trim: true,
        },
      },
    ],
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
    },
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Cashier is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['completed', 'refunded', 'cancelled'],
        message: 'Status must be completed, refunded, or cancelled',
      },
      default: 'completed',
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for common queries
saleSchema.index({ createdAt: -1 });
saleSchema.index({ customer: 1 });
saleSchema.index({ cashier: 1 });
saleSchema.index({ status: 1 });

module.exports = mongoose.model('Sale', saleSchema);
