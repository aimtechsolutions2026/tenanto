import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  getProperties,
  getProperty,
  getPropertyUnits,
  createProperty,
  updateProperty,
  deleteProperty,
  getPropertyStats,
} from '../controllers/propertyController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery, validateBody, validateParams } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const propertyQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  search: z.string().optional(),
  propertyType: z.enum(['apartment', 'house', 'commercial', 'land', 'other']).optional(),
  status: z.enum(['all', 'active', 'archived']).optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
});

const propertyIdSchema = z.object({
  id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid property ID'),
});

const createPropertySchema = z.object({
  name: z.string().min(1, 'Property name is required').max(100, 'Property name cannot exceed 100 characters'),
  propertyType: z.enum(['apartment', 'house', 'commercial', 'land', 'other']),
  address: z.string().min(1, 'Address is required').max(200, 'Address cannot exceed 200 characters'),
  city: z.string().min(1, 'City is required').max(50, 'City cannot exceed 50 characters'),
  state: z.string().min(1, 'State is required').max(50, 'State cannot exceed 50 characters'),
  postalCode: z.string().min(1, 'Postal code is required').max(20, 'Postal code cannot exceed 20 characters'),
  country: z.string().min(1, 'Country is required'),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
});

const updatePropertySchema = z.object({
  name: z.string().min(1, 'Property name is required').max(100).optional(),
  propertyType: z.enum(['apartment', 'house', 'commercial', 'land', 'other']).optional(),
  address: z.string().min(1).max(200).optional(),
  city: z.string().min(1).max(50).optional(),
  state: z.string().min(1).max(50).optional(),
  postalCode: z.string().min(1).max(20).optional(),
  country: z.string().min(1).optional(),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

// Apply auth to all routes
router.use(protect);

// Public routes for landlords
router.get('/', validateQuery(propertyQuerySchema), asyncHandler(getProperties));
router.get('/:id/stats', validateParams(propertyIdSchema), asyncHandler(getPropertyStats));
router.get('/:id/units', validateParams(propertyIdSchema), asyncHandler(getPropertyUnits));
router.get('/:id', validateParams(propertyIdSchema), asyncHandler(getProperty));
router.post('/', validateBody(createPropertySchema), asyncHandler(createProperty));
router.patch('/:id', validateParams(propertyIdSchema), validateBody(updatePropertySchema), asyncHandler(updateProperty));
router.delete('/:id', validateParams(propertyIdSchema), asyncHandler(deleteProperty));

export default router;