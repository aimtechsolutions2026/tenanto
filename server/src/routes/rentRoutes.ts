import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import {
  getRentRecords,
  getRentRecord,
  updateRentRecord,
  bulkUpdateRentRecords,
  getRentSummary,
  getUpcomingPayments,
  getOverduePayments,
  markOverduePayments,
} from '../controllers/rentController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery, validateBody, validateParams } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const rentQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenantId: z.string().optional(),
  tenancyId: z.string().optional(),
  month: z.string().optional(),
  search: z.string().optional(),
  status: z.enum(['all', 'pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sort: z.string().optional(),
});

const rentIdSchema = z.object({
  id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid rent record ID'),
});

const updateRentRecordSchema = z.object({
  paidAmount: z.number().min(0).optional(),
  status: z.enum(['pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
  paidDate: z.string().optional(),
  paymentMethod: z.string().optional(),
  transactionId: z.string().optional(),
  receiptUrl: z.string().url().optional(),
  notes: z.string().optional(),
  lateFee: z.number().min(0).optional(),
});

const bulkUpdateSchema = z.object({
  records: z.array(z.object({
    id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid record ID'),
    paidAmount: z.number().min(0).optional(),
    status: z.enum(['pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
    paidDate: z.string().optional(),
    paymentMethod: z.string().optional(),
    transactionId: z.string().optional(),
    notes: z.string().optional(),
  })).min(1),
});

// Apply auth to all routes
router.use(protect);

// Public routes for landlords
router.get('/', validateQuery(rentQuerySchema), asyncHandler(getRentRecords));
router.get('/summary', asyncHandler(getRentSummary));
router.get('/upcoming', asyncHandler(getUpcomingPayments));
router.get('/overdue', asyncHandler(getOverduePayments));
router.patch('/mark-overdue', asyncHandler(markOverduePayments));
router.patch('/bulk', validateBody(bulkUpdateSchema), asyncHandler(bulkUpdateRentRecords));
router.get('/:id', validateParams(rentIdSchema), asyncHandler(getRentRecord));
router.patch('/:id', validateParams(rentIdSchema), validateBody(updateRentRecordSchema), asyncHandler(updateRentRecord));

export default router;