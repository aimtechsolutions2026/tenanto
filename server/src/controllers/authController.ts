import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { User, IUser } from '../models/User.js';
import { config } from '../config/index.js';
import { AuthRequest } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { z } from 'zod';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  mobile: z.string().min(10, 'Mobile must be at least 10 digits').max(15).optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['landlord', 'tenant']),
}).refine(data => data.email || data.mobile, {
  message: 'Either email or mobile is required',
  path: ['email'],
});

const loginSchema = z.object({
  emailOrMobile: z.string().min(1, 'Email or mobile is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['landlord', 'tenant']),
});

// Transform frontend's emailOrMobile to identifier for backend logic
const transformLoginBody = (body: any) => ({
  ...body,
  identifier: body.emailOrMobile || body.identifier,
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

const generateTokens = (userId: string) => {
  const accessToken = jwt.sign({ id: userId }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign({ id: userId, type: 'refresh' }, config.jwt.secret, {
    expiresIn: config.jwt.refreshExpiresIn as jwt.SignOptions['expiresIn'],
  });
  return { accessToken, refreshToken };
};

const setTokenCookies = (res: Response, accessToken: string, refreshToken: string) => {
  const isProduction = config.nodeEnv === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
};

const clearTokenCookies = (res: Response) => {
  const isProduction = config.nodeEnv === 'production';
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
  });
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
  });
};

export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  const data = registerSchema.parse(req.body);

  // Check if user already exists
  const orConditions: Array<{ email?: string; mobile?: string }> = [];
  if (data.email) {
    orConditions.push({ email: data.email.toLowerCase() });
  }
  if (data.mobile) {
    orConditions.push({ mobile: data.mobile });
  }

  const existingUser = orConditions.length > 0
    ? await User.findOne({ $or: orConditions })
    : null;

  if (existingUser) {
    throw new AppError('User with this email or mobile already exists', 409);
  }

  // Create user
  const user = await User.create({
    name: data.name,
    email: data.email || undefined,
    mobile: data.mobile || undefined,
    password: data.password,
    role: data.role,
  });

  const { accessToken, refreshToken } = generateTokens(user._id.toString());
  setTokenCookies(res, accessToken, refreshToken);

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    },
  });
};

export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  const data = loginSchema.parse(req.body);

  // Find user by email or mobile
  const identifier = data.emailOrMobile;
  const isEmail = identifier.includes('@');
  const user = await User.findOne(
    isEmail ? { email: identifier.toLowerCase() } : { mobile: identifier }
  ).select('+password');

  if (!user) {
    throw new AppError('Invalid credentials', 401);
  }

  if (user.role !== data.role) {
    throw new AppError('Invalid role for this account', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account is deactivated', 401);
  }

  const isMatch = await user.comparePassword(data.password);
  if (!isMatch) {
    throw new AppError('Invalid credentials', 401);
  }

  const { accessToken, refreshToken } = generateTokens(user._id.toString());
  setTokenCookies(res, accessToken, refreshToken);

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    },
  });
};

export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  clearTokenCookies(res);
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const refresh = async (req: AuthRequest, res: Response): Promise<void> => {
  const { refreshToken } = refreshSchema.parse(req.body);

  try {
    const decoded = jwt.verify(refreshToken, config.jwt.secret) as { id: string; type: string };

    if (decoded.type !== 'refresh') {
      throw new AppError('Invalid token type', 401);
    }

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      throw new AppError('User not found or inactive', 401);
    }

    const tokens = generateTokens(user._id.toString());
    setTokenCookies(res, tokens.accessToken, tokens.refreshToken);

    res.json({
      success: true,
      data: tokens,
    });
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError('Refresh token expired', 401);
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AppError('Invalid refresh token', 401);
    }
    throw error;
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Not authenticated', 401);
  }

  res.json({
    success: true,
    data: req.user.toJSON(),
  });
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Not authenticated', 401);
  }

  const updateSchema = z.object({
    name: z.string().min(2).max(50).optional(),
    email: z.string().email().optional().or(z.literal('')),
    mobile: z.string().min(10).max(15).optional().or(z.literal('')),
  });

  const data = updateSchema.parse(req.body);

  // Check for duplicate email/mobile
  if (data.email) {
    const existing = await User.findOne({ email: data.email, _id: { $ne: req.user._id } });
    if (existing) throw new AppError('Email already in use', 409);
  }
  if (data.mobile) {
    const existing = await User.findOne({ mobile: data.mobile, _id: { $ne: req.user._id } });
    if (existing) throw new AppError('Mobile already in use', 409);
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: data },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: user!.toJSON(),
  });
};

export const updatePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Not authenticated', 401);
  }

  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    confirmPassword: z.string(),
  }).refine(data => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

  const data = schema.parse(req.body);

  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw new AppError('User not found', 404);

  const isMatch = await user.comparePassword(data.currentPassword);
  if (!isMatch) throw new AppError('Current password is incorrect', 401);

  user.password = data.newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully',
  });
};

export const updatePreferences = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Not authenticated', 401);
  }

  const schema = z.object({
    language: z.string().optional(),
    timezone: z.string().optional(),
    dateFormat: z.string().optional(),
    currency: z.string().optional(),
    emailNotifications: z.boolean().optional(),
    pushNotifications: z.boolean().optional(),
    rentReminders: z.boolean().optional(),
    maintenanceAlerts: z.boolean().optional(),
    documentUpdates: z.boolean().optional(),
    marketingEmails: z.boolean().optional(),
    twoFactorEnabled: z.boolean().optional(),
    sessionTimeout: z.number().optional(),
    loginAlerts: z.boolean().optional(),
    theme: z.enum(['light', 'dark', 'system']).optional(),
    compactMode: z.boolean().optional(),
    animations: z.boolean().optional(),
  });

  const rawPreferences =
    req.body && typeof req.body.preferences === 'object' && req.body.preferences !== null
      ? req.body.preferences
      : req.body;
  const data = schema.parse(rawPreferences);

  const currentPrefs =
    typeof (req.user.preferences as any)?.toObject === 'function'
      ? (req.user.preferences as any).toObject()
      : req.user.preferences || {};

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { preferences: { ...currentPrefs, ...data } } },
    { new: true }
  );

  res.json({
    success: true,
    message: 'Preferences updated successfully',
    data: user!.toJSON(),
  });
};