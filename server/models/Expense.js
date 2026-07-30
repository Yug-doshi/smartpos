/**
 * Expense Model
 * Tracks business expenses with categorization.
 * Supports receipt image URL and user tracking.
 */
const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide an expense title'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Please provide an amount'],
      min: [0, 'Amount cannot be negative'],
    },
    category: {
      type: String,
      enum: {
        values: [
          'rent',
          'utilities',
          'salary',
          'inventory',
          'marketing',
          'maintenance',
          'transport',
          'food',
          'office_supplies',
          'other',
        ],
        message: 'Please select a valid expense category',
      },
      required: [true, 'Please provide an expense category'],
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    receipt: {
      type: String, // URL to receipt image
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Created by user is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Index for date-range queries
expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
