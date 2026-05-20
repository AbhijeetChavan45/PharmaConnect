const Medicine = require('../models/Medicine');
const Reservation = require('../models/Reservation');
const User = require('../models/User');

// @desc    Get pharmacy dashboard stats
// @route   GET /api/dashboard/pharmacy
// @access  Private (Pharmacy)
exports.getPharmacyDashboard = async (req, res) => {
  try {
    const pharmacyId = req.user.id;

    const totalMedicines = await Medicine.countDocuments({ pharmacyId });
    const totalReservations = await Reservation.countDocuments({ pharmacyId });
    const pendingReservations = await Reservation.countDocuments({ 
      pharmacyId, 
      status: 'pending' 
    });
    
    const lowStockMedicines = await Medicine.find({ 
      pharmacyId, 
      stock: { $lt: 10 }
    }).select('name stock');

    const recentReservations = await Reservation.find({ pharmacyId })
      .populate('userId', 'name')
      .sort('-createdAt')
      .limit(5);

    res.status(200).json({
      success: true,
      message: 'Pharmacy dashboard data retrieved',
      data: {
        totalMedicines,
        totalReservations,
        pendingReservations,
        lowStockCount: lowStockMedicines.length,
        lowStockMedicines,
        recentReservations,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get admin dashboard stats
// @route   GET /api/dashboard/admin
// @access  Private (Admin)
exports.getAdminDashboard = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalPharmacies = await User.countDocuments({ role: 'pharmacy' });
    const totalReservations = await Reservation.countDocuments();
    
    const recentActivity = await Reservation.find()
      .populate('userId', 'name')
      .populate('pharmacyId', 'name')
      .sort('-createdAt')
      .limit(10);

    res.status(200).json({
      success: true,
      message: 'Admin dashboard data retrieved',
      data: {
        totalUsers,
        totalPharmacies,
        totalReservations,
        recentActivity
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
