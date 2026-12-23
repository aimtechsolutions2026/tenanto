import { Router } from 'express';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import propertyRoutes from './propertyRoutes.js';
import unitRoutes from './unitRoutes.js';
import tenancyRoutes from './tenancyRoutes.js';
import rentRoutes from './rentRoutes.js';
import documentRoutes from './documentRoutes.js';
import tenantRoutes from './tenantRoutes.js';
import landlordTenantRoutes from './landlordTenantRoutes.js';
import userRoutes from './userRoutes.js';

const router = Router();

// API v1 routes
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/properties', propertyRoutes);
router.use('/units', unitRoutes);
router.use('/tenancies', tenancyRoutes);
router.use('/rent', rentRoutes);
router.use('/rent-records', rentRoutes);
router.use('/documents', documentRoutes);
router.use('/tenant', tenantRoutes);
router.use('/tenants', landlordTenantRoutes);
router.use('/users', userRoutes);

export default router;