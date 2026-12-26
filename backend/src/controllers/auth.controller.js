import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const OTP_TTL_MS = 15 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

function signAuthToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      assignedWard: user.assignedWard || null,
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashToken(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function logDevOtp(email, otp) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[DEV OTP] Email: ${email} | OTP: ${otp}`);
  }
}

function logDevResetToken(email, token) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[DEV RESET TOKEN] Email: ${email} | Token: ${token}`);
  }
}

export async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;
    const existing = await User.findOne({ email });

    if (existing && existing.isEmailVerified) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const otp = generateSixDigitOtp();
    const otpHash = await bcrypt.hash(otp, BCRYPT_ROUNDS);
    const otpExpires = new Date(Date.now() + OTP_TTL_MS);

    let user;
    if (existing) {
      existing.name = name;
      existing.passwordHash = passwordHash;
      existing.phone = phone || '';
      existing.otpHash = otpHash;
      existing.otpExpires = otpExpires;
      user = await existing.save();
    } else {
      user = await User.create({
        name,
        email,
        passwordHash,
        phone: phone || '',
        role: 'citizen',
        isEmailVerified: false,
        otpHash,
        otpExpires,
      });
    }

    logDevOtp(user.email, otp);

    return res.status(201).json({
      message: 'Registration successful. Check the server console for your 6-digit verification OTP.',
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    });
  } catch (err) {
    return next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: 'Invalid email or OTP' });
    }

    if (user.isEmailVerified) {
      const token = signAuthToken(user);
      return res.json({
        message: 'Email is already verified',
        token,
        user: user.toPublicJSON(),
      });
    }

    if (!user.otpHash || !user.otpExpires || user.otpExpires.getTime() < Date.now()) {
      return res.status(400).json({ message: 'OTP has expired. Please register again to get a new code.' });
    }

    const isMatch = await bcrypt.compare(otp, user.otpHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or OTP' });
    }

    user.isEmailVerified = true;
    user.otpHash = null;
    user.otpExpires = null;
    await user.save();

    const token = signAuthToken(user);

    return res.json({
      message: 'Email verified successfully',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        message: 'Please verify your email before logging in',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      });
    }

    const token = signAuthToken(user);

    return res.json({
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  return res.json({ message: 'Logged out successfully' });
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (user) {
      const resetToken = crypto.randomBytes(16).toString('hex');
      user.resetTokenHash = hashToken(resetToken);
      user.resetTokenExpires = new Date(Date.now() + RESET_TTL_MS);
      await user.save();

      logDevResetToken(user.email, resetToken);
    }

    return res.json({
      message: 'If an account exists for that email, a password reset token has been generated (check server console in dev).',
    });
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { email, token, newPassword } = req.body;
    const user = await User.findOne({ email });

    if (
      !user ||
      !user.resetTokenHash ||
      !user.resetTokenExpires ||
      user.resetTokenExpires.getTime() < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const tokenHash = hashToken(token);
    if (tokenHash !== user.resetTokenHash) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    await user.save();

    return res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user.toPublicJSON() });
}

export async function updateProfile(req, res, next) {
  try {
    const { name, phone } = req.body;
    req.user.name = name;
    req.user.phone = phone || '';
    await req.user.save();

    return res.json({
      message: 'Profile updated successfully',
      user: req.user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const isMatch = await bcrypt.compare(currentPassword, req.user.passwordHash);

    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    req.user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await req.user.save();

    return res.json({ message: 'Password changed successfully' });
  } catch (err) {
    return next(err);
  }
}
