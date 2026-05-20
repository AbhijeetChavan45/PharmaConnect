const { check } = require('express-validator');

exports.reservationValidator = [
  check('pharmacyId', 'Valid Pharmacy ID is required').isMongoId(),
  check('address', 'Address is required').notEmpty().trim(),
  check('medicineItems', 'Medicine items must be an array').isArray({ min: 1 }),
  check('medicineItems.*.medicineId', 'Valid Medicine ID is required').isMongoId(),
  check('medicineItems.*.quantity', 'Quantity must be at least 1').isInt({ min: 1 }),
];
