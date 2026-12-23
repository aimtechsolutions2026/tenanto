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
  limit: z.coerce.number().min(1).max(100).default(50),
  status: z.enum(['all', 'pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
  sort: z.string().optional(),
  search: z.string().optional(),
  category: z.string().optional(),
});

const formatTenantDoc = (doc: any) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: true }) : doc;
  const visibleTo: string[] = Array.isArray(obj.visibleTo) ? obj.visibleTo : [];
  return {
    ...obj,
    id: String(obj._id || obj.id),
    originalName: obj.name,
    url: obj.fileUrl,
    size: obj.fileSize,
    visibility: visibleTo.includes('tenant') ? 'shared_with_tenant' : 'landlord_only',
  };
};

const formatTenantRent = (doc: any) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: true }) : doc;
  return {
    ...obj,
    id: String(obj._id || obj.id),
    billingMonth: obj.period,
    amountDue: obj.amount,
    amountPaid: obj.paidAmount ?? 0,
    paymentDate: obj.paidDate,
    remarks: obj.notes,
  };
};

const formatTenancySummary = (tenancy: any) => {
  if (!tenancy) return null;
  const obj = typeof tenancy.toObject === 'function' ? tenancy.toObject({ virtuals: true }) : tenancy;
  const propertyObj = obj.propertyId && typeof obj.propertyId === 'object' ? obj.propertyId : null;
  const unitObj = obj.unitId && typeof obj.unitId === 'object' ? obj.unitId : null;
  const landlordObj = obj.landlordId && typeof obj.landlordId === 'object' ? obj.landlordId : null;
  return {
    ...obj,
    id: String(obj._id || obj.id),
    propertyId: propertyObj ? String(propertyObj._id) : String(obj.propertyId || ''),
    unitId: unitObj ? String(unitObj._id) : String(obj.unitId || ''),
    landlordId: landlordObj ? String(landlordObj._id) : String(obj.landlordId || ''),
    propertyName: propertyObj?.name || '',
    unitName: unitObj?.unitNumber || '',
    property: propertyObj ? { ...propertyObj, id: String(propertyObj._id) } : undefined,
    unit: unitObj ? { ...unitObj, id: String(unitObj._id) } : undefined,
    landlord: landlordObj ? { ...landlordObj, id: String(landlordObj._id) } : undefined,
  };
};

// Get tenant dashboard stats
export const getTenantDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = new mongoose.Types.ObjectId(req.userId!);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  // Get current active tenancy
  const currentTenancy = await Tenancy.findOne({
    tenantId,
    status: 'active',
  })
    .populate('propertyId', 'name address city state')
    .populate('unitId', 'unitNumber type')
    .populate('landlordId', 'name email mobile');

  // Get upcoming rent payments
  const upcomingPayments = await RentRecord.find({
    tenantId,
    status: { $in: ['pending', 'overdue'] },
  })
    .sort({ dueDate: 1 })
    .limit(5)
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber');

  // Get recent documents from active tenancy
  const tenancies = await Tenancy.find({ tenantId }).select('_id');
  const tenancyIds = tenancies.map((t) => t._id);

  const [recentDocuments, totalDocuments] = await Promise.all([
    tenancyIds.length > 0
      ? DocumentModel.find({ tenancyId: { $in: tenancyIds }, visibleTo: 'tenant' })
          .sort({ createdAt: -1 })
          .limit(5)
      : Promise.resolve([]),
    tenancyIds.length > 0
      ? DocumentModel.countDocuments({ tenancyId: { $in: tenancyIds }, visibleTo: 'tenant' })
      : Promise.resolve(0),
  ]);

  // Calculate stats
  const [paymentStats, paidThisMonthAgg, overdueAgg, nextPayment] = await Promise.all([
    RentRecord.aggregate([
      { $match: { tenantId, status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$paidAmount' }, count: { $sum: 1 } } },
    ]),
    RentRecord.aggregate([
      { $match: { tenantId, status: 'paid', paidDate: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $group: { _id: null, total: { $sum: '$paidAmount' } } },
    ]),
    RentRecord.aggregate([
      { $match: { tenantId, status: 'overdue' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    RentRecord.findOne({ tenantId, status: 'pending' }).sort({ dueDate: 1 }),
  ]);

  const stats = {
    totalPaymentsMade: paymentStats[0]?.count || 0,
    totalAmountPaid: paymentStats[0]?.total || 0,
    nextPaymentDate: nextPayment?.dueDate || null,
    nextPaymentAmount: nextPayment?.amount || 0,
    leaseStartDate: currentTenancy?.startDate || null,
    leaseEndDate: currentTenancy?.endDate || null,
  };

  res.json({
    success: true,
    monthlyRent: currentTenancy?.monthlyRent || 0,
    rentPaidThisMonth: paidThisMonthAgg[0]?.total || 0,
    overdueAmount: overdueAgg[0]?.total || 0,
    rentOverdueCount: overdueAgg[0]?.count || 0,
    totalDocuments,
    unreadDocuments: 0,
    data: {
      monthlyRent: currentTenancy?.monthlyRent || 0,
      rentPaidThisMonth: paidThisMonthAgg[0]?.total || 0,
      overdueAmount: overdueAgg[0]?.total || 0,
      rentOverdueCount: overdueAgg[0]?.count || 0,
      totalDocuments,
      unreadDocuments: 0,
      currentTenancy: formatTenancySummary(currentTenancy),
      upcomingPayments: upcomingPayments.map(formatTenantRent),
      recentDocuments: recentDocuments.map(formatTenantDoc),
      stats,
    },
  });
};

// Get current active tenancy for logged-in tenant
export const getTenantCurrentTenancy = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = new mongoose.Types.ObjectId(req.userId!);
  const tenancy = await Tenancy.findOne({ tenantId, status: 'active' })
    .populate('propertyId', 'name address city state postalCode propertyType amenities description')
    .populate('unitId', 'unitNumber type floor area bedrooms bathrooms furnishingStatus status amenities')
    .populate('landlordId', 'name email mobile');

  res.json({
    success: true,
    data: formatTenancySummary(tenancy),
  });
};

// Get current property for logged-in tenant
export const getTenantProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = new mongoose.Types.ObjectId(req.userId!);
  const tenancy = await Tenancy.findOne({ tenantId, status: 'active' }).populate('propertyId');
  const property = tenancy?.propertyId as any;
  res.json({
    success: true,
    data: property ? { ...property.toObject({ virtuals: true }), id: String(property._id), type: property.propertyType } : null,
  });
};

// Get current unit for logged-in tenant
export const getTenantUnit = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = new mongoose.Types.ObjectId(req.userId!);
  const tenancy = await Tenancy.findOne({ tenantId, status: 'active' }).populate('unitId');
  const unit = tenancy?.unitId as any;
  res.json({
    success: true,
    data: unit ? { ...unit.toObject({ virtuals: true }), id: String(unit._id) } : null,
  });
};

// Get upcoming rent payments for logged-in tenant
export const getTenantUpcomingRent = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = new mongoose.Types.ObjectId(req.userId!);
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));

  const records = await RentRecord.find({
    tenantId,
    status: { $in: ['pending', 'overdue'] },
  })
    .sort({ dueDate: 1 })
    .limit(limit)
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber');

  res.json({
    success: true,
    data: records.map(formatTenantRent),
  });
};

// Get rent summary for logged-in tenant
export const getTenantRentSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = new mongoose.Types.ObjectId(req.userId!);
  const records = await RentRecord.find({ tenantId }).lean();
  const totalPaid = records.filter((r) => r.status === 'paid').reduce((sum, r) => sum + (r.paidAmount || r.amount || 0), 0);
  const overdueCount = records.filter((r) => r.status === 'overdue').length;
  const pendingCount = records.filter((r) => r.status === 'pending').length;
  const paidCount = records.filter((r) => r.status === 'paid').length;

  res.json({
    success: true,
    data: { totalPaid, overdueCount, pendingCount, paidCount },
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
  const { page, limit, status, sort } = querySchema.parse(req.query);
  const tenantId = new mongoose.Types.ObjectId(req.userId!);

  const filter: any = { tenantId };
  if (status && status !== 'all') filter.status = status;
  const sortOption: any = sort ? { [sort.startsWith('-') ? sort.slice(1) : sort]: sort.startsWith('-') ? -1 : 1 } : { dueDate: -1 };

  const skip = (page - 1) * limit;

  const [records, total] = await Promise.all([
    RentRecord.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('propertyId', 'name')
      .populate('unitId', 'unitNumber'),
    RentRecord.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: records.map(formatTenantRent),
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
  const { search, category, sort, limit } = querySchema.parse(req.query);
  const tenantId = req.userId;

  // Find tenancies for this tenant
  const tenantIdObj = new mongoose.Types.ObjectId(tenantId);
  const tenancies = await Tenancy.find({ tenantId: tenantIdObj }).select('_id');

  const tenancyIds = tenancies.map(t => t._id);

  const filter: any = {
    tenancyId: { $in: tenancyIds },
    visibleTo: 'tenant',
  };
  if (category && category !== 'all') filter.category = category;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const sortOption: any = sort ? { [sort.startsWith('-') ? sort.slice(1) : sort]: sort.startsWith('-') ? -1 : 1 } : { createdAt: -1 };

  const documents = await DocumentModel.find(filter)
    .sort(sortOption)
    .limit(limit);

  res.json({
    success: true,
    data: documents.map(formatTenantDoc),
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

// List tenants for logged-in landlord
export const getLandlordTenants = async (req: AuthRequest, res: Response): Promise<void> => {
  const landlordId = new mongoose.Types.ObjectId(req.userId!);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const filter: any = { landlordId, role: 'tenant' };
  if (search) {
    filter.$or = [
      { name: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') },
      { mobile: new RegExp(search, 'i') },
    ];
  }

  const [tenants, activeTenancies] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }),
    Tenancy.find({ landlordId, status: 'active' })
      .populate('propertyId', 'name address')
      .populate('unitId', 'unitNumber type')
      .lean(),
  ]);

  const tenancyByTenant = new Map<string, any>();
  for (const t of activeTenancies) {
    tenancyByTenant.set(String(t.tenantId), formatTenancySummary(t));
  }

  const data = tenants.map((t) => {
    const obj = t.toObject({ virtuals: true });
    return {
      ...obj,
      id: String(obj._id),
      currentTenancy: tenancyByTenant.get(String(obj._id)) || null,
    };
  });

  res.json({
    success: true,
    data,
    total: data.length,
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

  // Get current tenancy and history
  const [tenancy, tenancies] = await Promise.all([
    Tenancy.findOne({
      tenantId: tenantIdObj,
      status: 'active',
    })
      .populate('propertyId', 'name address')
      .populate('unitId', 'unitNumber'),
    Tenancy.find({ tenantId: tenantIdObj })
      .sort({ createdAt: -1 })
      .populate('propertyId', 'name address')
      .populate('unitId', 'unitNumber'),
  ]);

  // Get rent records for this tenant
  const rentRecords = await RentRecord.find({ tenantId: tenantIdObj })
    .sort({ dueDate: -1 })
    .limit(10)
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber');

  const tenancyIds = tenancies.map((t: any) => t._id);

  const documents = await DocumentModel.find({
    tenancyId: { $in: tenancyIds },
  }).sort({ createdAt: -1 }).limit(10);

  const tenantObj = tenant.toObject({ virtuals: true });

  res.json({
    success: true,
    data: {
      ...tenantObj,
      id: String(tenantObj._id),
      currentTenancy: formatTenancySummary(tenancy),
      tenancies: tenancies.map(formatTenancySummary),
      recentRentRecords: rentRecords.map(formatTenantRent),
      recentDocuments: documents.map(formatTenantDoc),
    },
  });
};