const { check } = require('express-validator');

exports.medicineValidator = [
  check('name', 'Medicine name is required').notEmpty().trim(),
  check('brand', 'Brand name is required').notEmpty().trim(),
  check('description', 'Description is required').notEmpty(),
  check('category', 'Category is required').notEmpty(),
  check('price', 'Price must be a positive number').isFloat({ gt: 0 }),
  check('stock', 'Stock must be a non-negative integer').isInt({ min: 0 }),
  check('prescriptionRequired', 'Must be a boolean').optional().isBoolean(),
  check('status', 'Invalid status').optional().isIn(['available', 'out-of-stock', 'discontinued']),
];
