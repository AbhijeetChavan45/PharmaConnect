const { check } = require('express-validator');

exports.registerValidator = [
  check('name', 'Name is required').notEmpty().trim(),
  check('email', 'Please include a valid email').isEmail().normalizeEmail(),
  check('password', 'Password must be at least 8 characters long, contain an uppercase letter, a number, and a special character')
    .isStrongPassword({
      minLength: 8,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1
    }),
  check('role', 'Invalid role').optional().isIn(['user', 'pharmacy', 'admin']),
];

exports.loginValidator = [
  check('email', 'Please include a valid email').isEmail().normalizeEmail(),
  check('password', 'Password is required').exists(),
];

exports.resetPasswordValidator = [
  check('token', 'Token is required').notEmpty(),
  check('password', 'Password must be at least 6 characters long').isLength({ min: 6 }),
];
