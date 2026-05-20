const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { generateAccessToken, generateRefreshToken } = require('../utils/tokenUtils');
const sendEmail = require('../utils/sendEmail');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { logAction } = require('../utils/logger');

// @desc    Register user
exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = Date.now() + 10 * 60 * 1000;
    const user = await User.create({ name, email, password, role, otp, otpExpiresAt });

    logAction(user._id, 'USER_REGISTERED', { email }, req.ip);

    try {
      await sendEmail({
        email: user.email,
        subject: 'Email Verification OTP',
        message: `Your verification OTP is ${otp}. It expires in 10 minutes.`,
      });

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please check your email for OTP.',
        data: { email: user.email }
      });
    } catch (err) {
      user.otp = undefined;
      user.otpExpiresAt = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(500).json({ success: false, message: 'Email could not be sent' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user & Send Tokens
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(401).json({ success: false, message: 'Please verify your email first' });
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    await RefreshToken.create({
      userId: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    logAction(user._id, 'LOGIN', { email }, req.ip);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Refresh Token (with rotation)
exports.refreshToken = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ success: false, message: 'No refresh token' });

    const storedToken = await RefreshToken.findOne({ token });
    if (!storedToken) {
      // Possible token theft, could invalidate all user tokens here
      res.clearCookie('refreshToken');
      return res.status(403).json({ success: false, message: 'Invalid refresh token' });
    }

    // Invalidate old token (Rotation)
    await RefreshToken.deleteOne({ _id: storedToken._id });

    jwt.verify(token, process.env.JWT_REFRESH_SECRET, async (err, decoded) => {
      if (err) return res.status(403).json({ success: false, message: 'Token expired' });

      const newAccessToken = generateAccessToken(decoded.id);
      const newRefreshToken = generateRefreshToken(decoded.id);

      await RefreshToken.create({
        userId: decoded.id,
        token: newRefreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(200).json({
        success: true,
        message: 'Token refreshed',
        data: { accessToken: newAccessToken }
      });
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Logout & Invalidate Tokens
exports.logout = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      const deleted = await RefreshToken.findOneAndDelete({ token });
      if (deleted) logAction(deleted.userId, 'LOGOUT', {}, req.ip);
    }
    res.clearCookie('refreshToken');
    res.status(200).json({ success: true, message: 'Logged out successfully', data: {} });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email, otp, otpExpiresAt: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid OTP or OTP expired' });
    user.isVerified = true;
    user.otp = undefined;
    user.otpExpiresAt = undefined;
    await user.save();
    res.status(200).json({ success: true, message: 'Email verified', data: {} });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
    try {
      const user = await User.findOne({ email: req.body.email });
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      const resetToken = crypto.randomBytes(20).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.resetPasswordExpiresAt = Date.now() + 10 * 60 * 1000;
      await user.save({ validateBeforeSave: false });
      try {
        await sendEmail({
          email: user.email,
          subject: 'Password Reset Token',
          message: `Your token: ${resetToken}`,
        });
        res.status(200).json({ success: true, message: 'Email sent', data: {} });
      } catch (err) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiresAt = undefined;
        await user.save({ validateBeforeSave: false });
        return res.status(500).json({ success: false, message: 'Email error' });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
};

exports.resetPassword = async (req, res) => {
    try {
      const resetPasswordToken = crypto.createHash('sha256').update(req.body.token).digest('hex');
      const user = await User.findOne({ resetPasswordToken, resetPasswordExpiresAt: { $gt: Date.now() } });
      if (!user) return res.status(400).json({ success: false, message: 'Invalid token' });
      user.password = req.body.password;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpiresAt = undefined;
      await user.save();
      res.status(200).json({ success: true, message: 'Success', data: {} });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Resend OTP
exports.resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'User already verified' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = Date.now() + 10 * 60 * 1000;

    user.otp = otp;
    user.otpExpiresAt = otpExpiresAt;
    await user.save();

    try {
      await sendEmail({
        email: user.email,
        subject: 'New Email Verification OTP',
        message: `Your new verification OTP is ${otp}. It expires in 10 minutes.`,
      });

      res.status(200).json({
        success: true,
        message: 'OTP resent successfully. Please check your email.',
        data: { email: user.email }
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: 'Email could not be sent' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, message: 'Profile retrieved', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
