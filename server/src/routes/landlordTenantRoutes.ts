import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { protect } from '../middleware/auth.js';
import { validateParams } from '../middleware/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getLandlordTenants, getTenantById } from '../controllers/tenantController.js';

const router = Router();

const tenantIdSchema = z.object({
  id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid tenant ID'),
});

router.use(protect);
router.get('/', asyncHandler(getLandlordTenants));
router.get('/:id', validateParams(tenantIdSchema), asyncHandler(getTenantById));

export default router;
