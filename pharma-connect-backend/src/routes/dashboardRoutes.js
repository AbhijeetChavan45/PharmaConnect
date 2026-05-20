const express = require('express');
const {
  getPharmacyDashboard,
  getAdminDashboard,
} = require('../controllers/dashboardController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/pharmacy', authorizeRoles('pharmacy'), getPharmacyDashboard);
router.get('/admin', authorizeRoles('admin'), getAdminDashboard);

module.exports = router;
