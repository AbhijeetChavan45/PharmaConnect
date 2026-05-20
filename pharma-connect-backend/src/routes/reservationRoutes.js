const express = require('express');
const {
  createReservation,
  getMyReservations,
  getPharmacyReservations,
  updateReservationStatus,
} = require('../controllers/reservationController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');
const { reservationValidator } = require('../validators/reservationValidator');
const validateResult = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(protect); // All reservation routes are protected

router.post('/', authorizeRoles('user'), reservationValidator, validateResult, createReservation);
router.get('/my', authorizeRoles('user'), getMyReservations);
router.get('/pharmacy', authorizeRoles('pharmacy'), getPharmacyReservations);
router.patch('/:id/status', updateReservationStatus);

module.exports = router;
