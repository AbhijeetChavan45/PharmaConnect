const express = require('express');
const {
  searchMedicines,
  checkAvailability,
  addMedicine,
  updateMedicine,
  deleteMedicine,
} = require('../controllers/medicineController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');
const { medicineValidator } = require('../validators/medicineValidator');
const validateResult = require('../middlewares/validateMiddleware');

const router = express.Router();

router.get('/search', searchMedicines);
router.get('/:id/availability', checkAvailability);

// Protected routes (Pharmacy and Admin only)
router.post('/', protect, authorizeRoles('pharmacy', 'admin'), medicineValidator, validateResult, addMedicine);
router.patch('/:id', protect, authorizeRoles('pharmacy', 'admin'), medicineValidator, validateResult, updateMedicine);
router.delete('/:id', protect, authorizeRoles('pharmacy', 'admin'), deleteMedicine);

module.exports = router;
