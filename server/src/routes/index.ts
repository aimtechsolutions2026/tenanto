import { Router } from 'express';
import authRoutes from './authRoutes.js';
import propertyRoutes from './propertyRoutes.js';
import unitRoutes from './unitRoutes.js';
import tenancyRoutes from './tenancyRoutes.js';
import rentRoutes from './rentRoutes.js';
import documentRoutes from './documentRoutes.js';
import tenantRoutes from './tenantRoutes.js';

const router = Router();

// API v1 routes
router.use('/auth', authRoutes);
router.use('/properties', propertyRoutes);
router.use('/units', unitRoutes);
router.use('/tenancies', tenancyRoutes);
router.use('/rent', rentRoutes);
router.use('/documents', documentRoutes);
router.use('/tenant', tenantRoutes);

export default router;