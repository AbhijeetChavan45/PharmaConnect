const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a medicine name'],
      trim: true,
    },
    brand: {
      type: String,
      required: [true, 'Please add a brand name'],
      trim: true,
    },
    genericName: {
      type: String,
      required: [true, 'Please add a generic/salt name'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please add a description'],
    },
    category: {
      type: String,
      required: [true, 'Please add a category'],
    },
    price: {
      type: Number,
      required: [true, 'Please add a price'],
    },
    stock: {
      type: Number,
      required: [true, 'Please add stock quantity'],
      default: 0,
    },
    prescriptionRequired: {
      type: Boolean,
      default: false,
    },
    pharmacyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['available', 'out-of-stock', 'discontinued'],
      default: 'available',
    },
  },
  {
    timestamps: true,
  }
);

// Index for search functionality
medicineSchema.index({ name: 'text', brand: 'text', category: 'text', genericName: 'text' });

module.exports = mongoose.model('Medicine', medicineSchema);
