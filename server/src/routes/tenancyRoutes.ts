import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  getTenancies,
  getTenancy,
  createTenancy,
  updateTenancy,
  deleteTenancy,
  endTenancy,
  getActiveTenancy,
  getTenancyHistory,
} from '../controllers/tenancyController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery, validateBody, validateParams } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const tenancyQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenantId: z.string().optional(),
  status: z.enum(['active', 'ended', 'terminated', 'pending']).optional(),
});

const tenancyHistoryQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

const tenancyIdSchema = z.object({
  id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid tenancy ID'),
});

const createTenancySchema = z.object({
  propertyId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid property ID'),
  unitId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid unit ID'),
  tenantId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid tenant ID'),
  startDate: z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid start date'),
  endDate: z.string().optional(),
  monthlyRent: z.number().min(0, 'Monthly rent must be positive'),
  depositAmount: z.number().min(0).optional(),
  paymentDay: z.number().min(1).max(31).default(1),
  paymentMethod: z.string().optional(),
  noticePeriod: z.number().min(0).optional(),
});

const updateTenancySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  monthlyRent: z.number().min(0).optional(),
  depositAmount: z.number().min(0).optional(),
  depositPaid: z.boolean().optional(),
  paymentDay: z.number().min(1).max(31).optional(),
  paymentMethod: z.string().optional(),
});

const endTenancySchema = z.object({
  terminationReason: z.string().min(1, 'Termination reason is required').max(500),
  terminationDate: z.string().optional(),
});

// Apply auth to all routes
router.use(protect);

// Public routes for landlords
router.get('/', validateQuery(tenancyQuerySchema), asyncHandler(getTenancies));
router.get('/history', validateQuery(tenancyHistoryQuerySchema), asyncHandler(getTenancyHistory));
router.get('/active', asyncHandler(getActiveTenancy));
router.get('/:id', validateParams(tenancyIdSchema), asyncHandler(getTenancy));
router.post('/', validateBody(createTenancySchema), asyncHandler(createTenancy));
router.patch('/:id', validateParams(tenancyIdSchema), validateBody(updateTenancySchema), asyncHandler(updateTenancy));
router.patch('/:id/end', validateParams(tenancyIdSchema), validateBody(endTenancySchema), asyncHandler(endTenancy));
router.delete('/:id', validateParams(tenancyIdSchema), asyncHandler(deleteTenancy));

export default router;