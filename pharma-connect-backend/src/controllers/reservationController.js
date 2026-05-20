const mongoose = require('mongoose');
const Reservation = require('../models/Reservation');
const Medicine = require('../models/Medicine');
const { logAction } = require('../utils/logger');

exports.createReservation = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { pharmacyId, medicineItems, address, prescriptionUrl } = req.body;

    if (!medicineItems || medicineItems.length === 0) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'No medicine items provided' });
    }

    let totalAmount = 0;
    let needsPrescription = false;

    // Use session for reads inside transaction to ensure consistency
    for (const item of medicineItems) {
      const medicine = await Medicine.findById(item.medicineId).session(session);
      if (!medicine) {
        await session.abortTransaction();
        return res.status(404).json({ success: false, message: `Medicine not found: ${item.medicineId}` });
      }
      if (medicine.stock < item.quantity) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: `Insufficient stock for ${medicine.name}` });
      }
      
      if (medicine.prescriptionRequired) {
        needsPrescription = true;
      }
      
      item.name = medicine.name;
      item.price = medicine.price;
      totalAmount += item.price * item.quantity;
    }

    if (needsPrescription && !prescriptionUrl) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'A prescription is required for one or more items' });
    }

    const reservationArray = await Reservation.create([{
      userId: req.user.id,
      pharmacyId,
      medicineItems,
      totalAmount,
      address,
      prescriptionUrl
    }], { session });

    const reservation = reservationArray[0];

    await session.commitTransaction();
    
    // Log asynchronously
    logAction(req.user.id, 'RESERVATION_CREATED', { reservationId: reservation._id, totalAmount }, req.ip);

    res.status(201).json({
      success: true,
      message: 'Reservation created successfully',
      data: reservation,
    });
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};

exports.getMyReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ userId: req.user.id })
      .populate('pharmacyId', 'name email')
      .sort('-createdAt');
    res.status(200).json({ success: true, message: 'Retrieved', data: { count: reservations.length, reservations } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPharmacyReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ pharmacyId: req.user.id })
      .populate('userId', 'name email')
      .sort('-createdAt');
    res.status(200).json({ success: true, message: 'Retrieved', data: { count: reservations.length, reservations } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateReservationStatus = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { status } = req.body;
    let reservation = await Reservation.findById(req.params.id).session(session);

    if (!reservation) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    const isPharmacy = req.user.role === 'pharmacy';
    const isUser = req.user.role === 'user';

    if (isPharmacy && reservation.pharmacyId.toString() !== req.user.id) {
      await session.abortTransaction();
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }
    if (isUser && reservation.userId.toString() !== req.user.id) {
      await session.abortTransaction();
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    if (isUser && status !== 'cancelled') {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Users can only cancel reservations' });
    }

    if (isPharmacy && !['confirmed', 'rejected', 'completed'].includes(status)) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Invalid status for pharmacy update' });
    }

    // Stock Transaction Logic
    if (status === 'confirmed' && reservation.status === 'pending') {
      for (const item of reservation.medicineItems) {
        const med = await Medicine.findById(item.medicineId).session(session);
        if (med.stock < item.quantity) {
           await session.abortTransaction();
           return res.status(400).json({ success: false, message: `Not enough stock to confirm ${med.name}` });
        }
        med.stock -= item.quantity;
        await med.save({ session });
      }
    }

    if (['cancelled', 'rejected'].includes(status) && reservation.status === 'confirmed') {
      for (const item of reservation.medicineItems) {
        const med = await Medicine.findById(item.medicineId).session(session);
        med.stock += item.quantity;
        await med.save({ session });
      }
    }

    reservation.status = status;
    await reservation.save({ session });

    await session.commitTransaction();

    logAction(req.user.id, 'RESERVATION_STATUS_UPDATE', { reservationId: reservation._id, newStatus: status }, req.ip);

    res.status(200).json({
      success: true,
      message: `Reservation status updated to ${status}`,
      data: reservation,
    });
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};
