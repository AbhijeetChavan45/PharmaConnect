const express = require('express');
const {
  register,
  login,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getMe,
  logout,
  refreshToken,
  resendOTP
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');
const { registerValidator, loginValidator, resetPasswordValidator } = require('../validators/authValidator');
const validateResult = require('../middlewares/validateMiddleware');

const router = express.Router();

router.post('/register', registerValidator, validateResult, register);
router.post('/login', loginValidator, validateResult, login);
router.post('/logout', logout);
router.post('/refresh-token', refreshToken);
router.post('/verify-email', verifyEmail);
router.post('/resend-otp', resendOTP);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPasswordValidator, validateResult, resetPassword);
router.get('/me', protect, getMe);

module.exports = router;
