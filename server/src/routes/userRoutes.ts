import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { updateProfile, updatePassword } from '../controllers/authController.js';

const router = Router();

router.use(protect);
router.patch('/profile', asyncHandler(updateProfile));
router.patch('/password', asyncHandler(updatePassword));

export default router;
