const mongoose = require('mongoose');

const pharmacyProfileSchema = new mongoose.Schema(
  {
    pharmacyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, 'Please add a business name'],
    },
    licenseNumber: {
      type: String,
      required: [true, 'Please add a license number'],
      unique: true,
    },
    address: {
      type: String,
      required: [true, 'Please add a full address'],
    },
    contactNumber: {
      type: String,
      required: [true, 'Please add a contact number'],
    },
    openingHours: {
      monday: { open: String, close: String },
      tuesday: { open: String, close: String },
      wednesday: { open: String, close: String },
      thursday: { open: String, close: String },
      friday: { open: String, close: String },
      saturday: { open: String, close: String },
      sunday: { open: String, close: String },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    adminApprovalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('PharmacyProfile', pharmacyProfileSchema);
