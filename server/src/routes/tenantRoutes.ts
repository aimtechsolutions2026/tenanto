import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  getTenantDashboard,
  getTenantProperties,
  getTenantCurrentTenancy,
  getTenantProperty,
  getTenantUnit,
  getTenantUpcomingRent,
  getTenantRentSummary,
  getTenantRentHistory,
  getTenantDocuments,
  getTenantProfile,
  updateTenantProfile,
  updateTenantPassword,
  getTenantById,
} from '../controllers/tenantController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery, validateBody, validateParams } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const tenantIdSchema = z.object({
  id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid tenant ID'),
});

const tenantRentQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  status: z.enum(['all', 'pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
  sort: z.string().optional(),
});

const updateTenantProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50).optional(),
  email: z.string().email('Please provide a valid email').optional(),
  mobile: z.string().min(10, 'Please provide a valid mobile number').optional(),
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
    sessionTimeout: z.number().min(1).optional(),
    loginAlerts: z.boolean().optional(),
    theme: z.enum(['light', 'dark', 'system']).optional(),
    compactMode: z.boolean().optional(),
    animations: z.boolean().optional(),
  }).optional(),
});

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

// Apply auth to all routes
router.use(protect);

// Tenant routes (self-service) - must come before /:id so static paths are not shadowed
router.get('/dashboard', asyncHandler(getTenantDashboard));
router.get('/tenancy/current', asyncHandler(getTenantCurrentTenancy));
router.get('/property', asyncHandler(getTenantProperty));
router.get('/unit', asyncHandler(getTenantUnit));
router.get('/properties', asyncHandler(getTenantProperties));
router.get('/rent/upcoming', asyncHandler(getTenantUpcomingRent));
router.get('/rent/summary', asyncHandler(getTenantRentSummary));
router.get('/rent', validateQuery(tenantRentQuerySchema), asyncHandler(getTenantRentHistory));
router.get('/documents', asyncHandler(getTenantDocuments));
router.get('/profile', asyncHandler(getTenantProfile));
router.patch('/profile', validateBody(updateTenantProfileSchema), asyncHandler(updateTenantProfile));
router.patch('/password', validateBody(updatePasswordSchema), asyncHandler(updateTenantPassword));

// Route for landlords (view tenant details)
router.get('/:id', validateParams(tenantIdSchema), asyncHandler(getTenantById));

export default router;