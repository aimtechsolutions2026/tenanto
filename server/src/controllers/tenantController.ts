import { Response } from 'express';
import { User } from '../models/User.js';
import { Property } from '../models/Property.js';
import { Unit } from '../models/Unit.js';
import { Tenancy } from '../models/Tenancy.js';
import { RentRecord } from '../models/RentRecord.js';
import { DocumentModel } from '../models/Document.js';
import { AuthRequest } from '../middleware/auth.js';
import { NotFoundError, AppError } from '../utils/AppError.js';
import { z } from 'zod';
import mongoose from 'mongoose';

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

// Get tenant dashboard stats
export const getTenantDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = new mongoose.Types.ObjectId(req.userId!);

  // Get current active tenancy
  const currentTenancy = await Tenancy.findOne({
    tenantId,
    status: 'active',
  }).populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber');

  // Get upcoming rent payments
  const upcomingPayments = await RentRecord.find({
    tenantId,
    status: 'pending',
    dueDate: { $gte: new Date() },
  })
    .sort({ dueDate: 1 })
    .limit(3)
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber');

  // Get recent documents from active tenancy
  const recentDocuments = currentTenancy
    ? await DocumentModel.find({
      tenancyId: currentTenancy._id,
    }).sort({ createdAt: -1 }).limit(5)
    : [];

  // Calculate stats
  const stats = {
    totalPaymentsMade: 0,
    totalAmountPaid: 0,
    nextPaymentDate: null as Date | null,
    nextPaymentAmount: 0,
    leaseStartDate: currentTenancy?.startDate || null,
    leaseEndDate: currentTenancy?.endDate || null,
  };

  // Get payment stats
  const paymentStats = await RentRecord.aggregate([
    { $match: { tenantId, status: 'paid' } },
    { $group: { _id: null, total: { $sum: '$paidAmount' }, count: { $sum: 1 } } },
  ]);

  if (paymentStats[0]) {
    stats.totalPaymentsMade = paymentStats[0].count;
    stats.totalAmountPaid = paymentStats[0].total;
  }

  // Get next payment
  const nextPayment = await RentRecord.findOne({
    tenantId,
    status: 'pending',
  }).sort({ dueDate: 1 });

  if (nextPayment) {
    stats.nextPaymentDate = nextPayment.dueDate;
    stats.nextPaymentAmount = nextPayment.amount;
  }

  res.json({
    success: true,
    data: {
      currentTenancy,
      upcomingPayments,
      recentDocuments,
      stats,
    },
  });
};

// Get tenant's properties
export const getTenantProperties = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.userId;

  // First, find the current tenancy
  const tenantIdObj = new mongoose.Types.ObjectId(tenantId);
  const tenancy = await Tenancy.findOne({
    tenantId: tenantIdObj,
    status: 'active',
  }).populate('propertyId', 'name address propertyType city state')
    .populate('unitId', 'unitNumber type status');

  if (!tenancy) {
    res.json({
      success: true,
      data: [],
    });
    return;
  }

  const property = tenancy.propertyId as any;
  const unit = tenancy.unitId as any;

  // Get property amenities
  const propertyDoc = await Property.findById(property._id).select('name address city state propertyType amenities images');

  res.json({
    success: true,
    data: [{
      property,
      unit,
      amenities: propertyDoc?.amenities || [],
      images: propertyDoc?.images || [],
    }],
  });
};

// Get tenant's rent history
export const getTenantRentHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page, limit } = querySchema.parse(req.query);
  const tenantId = new mongoose.Types.ObjectId(req.userId!);

  const skip = (page - 1) * limit;

  const [records, total] = await Promise.all([
    RentRecord.find({ tenantId })
      .sort({ dueDate: -1 })
      .skip(skip)
      .limit(limit)
      .populate('propertyId', 'name')
      .populate('unitId', 'unitNumber'),
    RentRecord.countDocuments({ tenantId }),
  ]);

  res.json({
    success: true,
    data: records,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

// Get tenant's documents
export const getTenantDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.userId;

  // Find tenancies for this tenant
  const tenantIdObj = new mongoose.Types.ObjectId(tenantId);
  const tenancies = await Tenancy.find({ tenantId: tenantIdObj }).select('_id');

  const tenancyIds = tenancies.map(t => t._id);

  const filter: any = {
    tenancyId: { $in: tenancyIds },
  };

  const documents = await DocumentModel.find(filter)
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: documents,
  });
};

// Get tenant profile
export const getTenantProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.userId;
  const tenantIdObj = new mongoose.Types.ObjectId(tenantId);

  const tenant = await User.findById(tenantIdObj).select('-password');

  if (!tenant) throw new NotFoundError('Tenant not found');

  // Get tenant's tenancy info
  const tenancy = await Tenancy.findOne({
    tenantId: tenantIdObj,
    status: 'active',
  }).populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber type');

  res.json({
    success: true,
    data: {
      profile: tenant,
      currentTenancy: tenancy,
    },
  });
};

// Update tenant profile
export const updateTenantProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.userId;
  const { name, email, mobile, preferences } = req.body;

  const tenant = await User.findById(tenantId);
  if (!tenant) throw new NotFoundError('Tenant not found');

  if (name) tenant.name = name;
  if (email) tenant.email = email;
  if (mobile) tenant.mobile = mobile;
  if (preferences) {
    tenant.preferences = {
      ...tenant.preferences,
      ...preferences,
    };
  }

  await tenant.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: tenant,
  });
};

// Update tenant password
export const updateTenantPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.userId;
  const { currentPassword, newPassword } = req.body;

  const tenant = await User.findById(tenantId).select('+password');
  if (!tenant) throw new NotFoundError('Tenant not found');

  const isValid = await tenant.comparePassword(currentPassword);
  if (!isValid) throw new AppError('Current password is incorrect', 401);

  tenant.password = newPassword;
  await tenant.save();

  res.json({
    success: true,
    message: 'Password updated successfully',
  });
};

// Get tenant by ID (for landlord viewing tenant details)
export const getTenantById = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid tenant ID', 400);
  }

  const tenantIdObj = new mongoose.Types.ObjectId(id);
  const landlordId = req.userId;

  const tenant = await User.findOne({
    _id: tenantIdObj,
    landlordId: new mongoose.Types.ObjectId(landlordId),
    role: 'tenant',
  }).select('-password');

  if (!tenant) throw new NotFoundError('Tenant not found');

  // Get current tenancy
  const tenancy = await Tenancy.findOne({
    tenantId: tenantIdObj,
    status: 'active',
  }).populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber');

  // Get rent records for this tenant
  const rentRecords = await RentRecord.find({ tenantId: tenantIdObj })
    .sort({ dueDate: -1 })
    .limit(10)
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber');

  // Get documents for tenant's tenancies
  const tenancies = await Tenancy.find({ tenantId: tenantIdObj }).select('_id');
  const tenancyIds = tenancies.map((t: any) => t._id);

  const documents = await DocumentModel.find({
    tenancyId: { $in: tenancyIds },
  }).sort({ createdAt: -1 }).limit(10);

  res.json({
    success: true,
    data: {
      tenant,
      currentTenancy: tenancy,
      recentRentRecords: rentRecords,
      recentDocuments: documents,
    },
  });
};