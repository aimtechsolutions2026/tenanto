import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  getDocuments,
  getDocument,
  uploadDocument,
  updateDocument,
  deleteDocument,
  downloadDocument,
  getDocumentsByContext,
  getDocumentsForTenant,
  generateRentReceipt,
} from '../controllers/documentController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery, validateBody, validateParams } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const documentQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  category: z.enum(['all', 'lease', 'agreement', 'receipt', 'notice', 'correspondence', 'maintenance', 'other']).optional(),
  visibility: z.enum(['all', 'landlord_only', 'shared_with_tenant']).optional(),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenancyId: z.string().optional(),
  search: z.string().optional(),
  isArchived: z.coerce.boolean().optional(),
});

const documentIdSchema = z.object({
  id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid document ID'),
});

const documentContextParamsSchema = z.object({
  propertyId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid property ID'),
  unitId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid unit ID'),
});

const tenantIdDocSchema = z.object({
  tenantId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid tenant ID'),
});

const rentRecordIdSchema = z.object({
  recordId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid rent record ID'),
});

const updateDocumentSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  category: z.enum(['lease', 'agreement', 'receipt', 'notice', 'correspondence', 'maintenance', 'other']).optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isArchived: z.boolean().optional(),
});

// Apply auth to all routes
router.use(protect);

// Public routes for landlords
router.get('/', validateQuery(documentQuerySchema), asyncHandler(getDocuments));
router.get('/by-context/:propertyId/:unitId', validateParams(documentContextParamsSchema), asyncHandler(getDocumentsByContext));
router.get('/tenant/:tenantId', validateParams(tenantIdDocSchema), asyncHandler(getDocumentsForTenant));
router.get('/:id', validateParams(documentIdSchema), asyncHandler(getDocument));
router.get('/:id/download', validateParams(documentIdSchema), asyncHandler(downloadDocument));
router.post('/upload', asyncHandler(uploadDocument));
router.post('/receipt/:recordId', validateParams(rentRecordIdSchema), asyncHandler(generateRentReceipt));
router.patch('/:id', validateParams(documentIdSchema), validateBody(updateDocumentSchema), asyncHandler(updateDocument));
router.delete('/:id', validateParams(documentIdSchema), asyncHandler(deleteDocument));

export default router;