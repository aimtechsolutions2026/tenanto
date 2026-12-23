import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getLandlordDashboard } from '../controllers/dashboardController.js';

const router = Router();

router.use(protect);
router.get('/landlord', asyncHandler(getLandlordDashboard));

export default router;
