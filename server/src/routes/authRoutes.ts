import { Router } from 'express';
import { z } from 'zod';
import {
  register,
  login,
  logout,
  refresh,
  getMe,
  updateProfile,
  updatePassword,
  updatePreferences,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50, 'Name cannot exceed 50 characters'),
  email: z.string().email('Please provide a valid email').optional().or(z.literal('')),
  mobile: z.string().min(10, 'Please provide a valid mobile number').max(15, 'Mobile number too long').optional().or(z.literal('')),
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

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50).optional(),
  email: z.string().email('Please provide a valid email').optional(),
  mobile: z.string().min(10, 'Mobile number too short').max(15, 'Mobile number too long').optional(),
});

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8, 'Please confirm your password'),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const updatePreferencesSchema = z.object({
  preferences: z.object({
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
    sessionTimeout: z.number().min(1, 'Session timeout must be at least 1 minute').optional(),
    loginAlerts: z.boolean().optional(),
    theme: z.enum(['light', 'dark', 'system']).optional(),
    compactMode: z.boolean().optional(),
    animations: z.boolean().optional(),
  }),
});

// Public routes
router.post('/register', validateBody(registerSchema), asyncHandler(register));
router.post('/landlord/register', validateBody(registerSchema), asyncHandler(register));
router.post('/login', validateBody(loginSchema), asyncHandler(login));
router.post('/refresh', validateBody(refreshSchema), asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));

// Protected routes
router.get('/me', protect, asyncHandler(getMe));
router.patch('/profile', protect, validateBody(updateProfileSchema), asyncHandler(updateProfile));
router.patch('/password', protect, validateBody(updatePasswordSchema), asyncHandler(updatePassword));
router.patch('/preferences', protect, validateBody(updatePreferencesSchema), asyncHandler(updatePreferences));

export default router;