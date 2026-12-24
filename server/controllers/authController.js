const crypto = require('crypto');
const User = require('../models/User');
const TraineeProfile = require('../models/TraineeProfile');
const TrainerProfile = require('../models/TrainerProfile');
const { signToken } = require('../middleware/auth');
const { createNotification, notifyMany } = require('../utils/notify');

const register = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, confirmPassword, role } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, and password are required.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and confirm password do not match.',
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    // Security: Admin accounts must never be publicly self-assignable
    const safeRole = role === 'trainer' ? 'trainer' : 'trainee';
    if (role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin accounts cannot be created through public registration.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : '',
      password,
      role: safeRole,
      approvalStatus: 'pending',
      isActive: true,
    });

    if (safeRole === 'trainee') {
      await TraineeProfile.create({ user: user._id });
    } else {
      await TrainerProfile.create({ user: user._id });
    }

    // Notify all admins of new pending registration
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await notifyMany(
      admins.map((a) => a._id),
      {
        title: 'New User Pending Approval',
        message: `${user.fullName} registered as a ${safeRole} and is awaiting approval.`,
        category: 'approval',
        link: '/admin/users',
      }
    );

    res.status(201).json({
      success: true,
      message:
        'Registration submitted successfully! Your account is pending administrator approval before you can access the dashboard.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    if (user.approvalStatus === 'pending' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        code: 'PENDING_APPROVAL',
        message: 'Your account is awaiting administrator approval. Please check back once approved.',
      });
    }

    if (user.approvalStatus === 'rejected' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        code: 'REJECTED',
        message: 'Your registration was not approved. Please contact the administrator.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user);

    res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    let profile = null;
    if (user.role === 'trainee') {
      profile = await TraineeProfile.findOne({ user: user._id });
    } else if (user.role === 'trainer') {
      profile = await TrainerProfile.findOne({ user: user._id });
    }
    res.json({
      success: true,
      user: user.toSafeJSON(),
      profile,
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    await createNotification({
      recipient: user._id,
      title: 'Password Updated',
      message: 'Your account password was changed successfully.',
      category: 'system',
    });

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide your email address.' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      // Do not leak user existence
      return res.json({
        success: true,
        message: 'If an account matches that email, a reset token has been generated.',
      });
    }

    const resetToken = crypto.randomBytes(20).toString('hex');
    const hashed = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = hashed;
    user.resetPasswordExpires = Date.now() + 30 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message:
        'Password reset link generated. (In local dev mode without SMTP, use the token below.)',
      ...(process.env.NODE_ENV !== 'production' ? { devResetToken: resetToken } : {}),
    });
  } catch (err) {
    next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Valid reset token and new password (min 8 characters) are required.',
      });
    }

    const hashed = crypto.createHash('sha256').update(String(token)).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is invalid or has expired.',
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successfully. You can now log in with your new password.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, changePassword, forgotPassword, resetPassword };
