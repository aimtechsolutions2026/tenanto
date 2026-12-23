import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  getUnits,
  getUnit,
  createUnit,
  updateUnit,
  deleteUnit,
} from '../controllers/unitController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery, validateBody, validateParams } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const unitTypeEnum = ['studio', '1bhk', '2bhk', '3bhk', '4bhk', 'office', 'shop', 'warehouse', 'other'] as const;

const unitQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  propertyId: z.string().optional(),
  status: z.enum(['vacant', 'occupied', 'maintenance', 'reserved']).optional(),
  type: z.enum(unitTypeEnum).optional(),
  search: z.string().optional(),
  sort: z.string().optional(),
});

const unitIdSchema = z.object({
  id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid unit ID'),
});

const createUnitSchema = z.object({
  propertyId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid property ID'),
  unitNumber: z.string().min(1, 'Unit number is required').max(20, 'Unit number cannot exceed 20 characters'),
  type: z.enum(unitTypeEnum),
  floor: z.number().min(0).max(200).optional(),
  area: z.number().min(0).optional(),
  bedrooms: z.number().min(0).max(20).optional(),
  bathrooms: z.number().min(0).max(20).optional(),
  furnishingStatus: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished']).default('unfurnished'),
  monthlyRent: z.number().min(0, 'Monthly rent is required'),
  depositAmount: z.number().min(0).optional(),
  amenities: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
});

const updateUnitSchema = z.object({
  unitNumber: z.string().min(1).max(20).optional(),
  type: z.enum(unitTypeEnum).optional(),
  floor: z.number().min(0).max(200).optional(),
  area: z.number().min(0).optional(),
  bedrooms: z.number().min(0).max(20).optional(),
  bathrooms: z.number().min(0).max(20).optional(),
  furnishingStatus: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished']).optional(),
  monthlyRent: z.number().min(0).optional(),
  depositAmount: z.number().min(0).optional(),
  status: z.enum(['vacant', 'occupied', 'maintenance', 'reserved']).optional(),
  amenities: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
  isActive: z.boolean().optional(),
});

// Apply auth to all routes
router.use(protect);

// Public routes for landlords
router.get('/', validateQuery(unitQuerySchema), asyncHandler(getUnits));
router.get('/:id', validateParams(unitIdSchema), asyncHandler(getUnit));
router.post('/', validateBody(createUnitSchema), asyncHandler(createUnit));
router.patch('/:id', validateParams(unitIdSchema), validateBody(updateUnitSchema), asyncHandler(updateUnit));
router.delete('/:id', validateParams(unitIdSchema), asyncHandler(deleteUnit));

export default router;