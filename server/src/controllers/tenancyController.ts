import { Response } from 'express';
import { Tenancy } from '../models/Tenancy.js';
import { Unit } from '../models/Unit.js';
import { Property } from '../models/Property.js';
import { User } from '../models/User.js';
import { RentRecord } from '../models/RentRecord.js';
import { AuthRequest } from '../middleware/auth.js';
import { AppError, NotFoundError } from '../utils/AppError.js';
import { z } from 'zod';
import mongoose from 'mongoose';

const createTenancySchema = z.object({
  propertyId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid property ID'),
  unitId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid unit ID'),
  tenantId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid tenant ID'),
  startDate: z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid start date'),
  endDate: z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid end date').optional().or(z.literal('')),
  monthlyRent: z.number().min(0, 'Monthly rent is required'),
  depositAmount: z.number().min(0).optional(),
  depositPaid: z.boolean().default(false),
  paymentDay: z.number().min(1).max(31).default(1),
  paymentMethod: z.string().max(50).optional(),
  noticePeriod: z.number().min(0).default(30),
});

const updateTenancySchema = z.object({
  endDate: z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid end date').optional().or(z.literal('')),
  monthlyRent: z.number().min(0).optional(),
  depositAmount: z.number().min(0).optional(),
  depositPaid: z.boolean().optional(),
  paymentDay: z.number().min(1).max(31).optional(),
  paymentMethod: z.string().max(50).optional(),
  noticePeriod: z.number().min(0).optional(),
  status: z.enum(['active', 'ended', 'terminated', 'pending']).optional(),
  terminationDate: z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid termination date').optional().or(z.literal('')),
  terminationReason: z.string().max(500).optional(),
});

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenantId: z.string().optional(),
  status: z.enum(['active', 'ended', 'terminated', 'pending']).optional(),
  search: z.string().optional(),
  sort: z.string().optional(),
});

export const createTenancy = async (req: AuthRequest, res: Response): Promise<void> => {
  const data = createTenancySchema.parse(req.body);
  const propertyId = new mongoose.Types.ObjectId(data.propertyId);
  const unitId = new mongoose.Types.ObjectId(data.unitId);
  const tenantId = new mongoose.Types.ObjectId(data.tenantId);

  // Verify property belongs to user
  const property = await Property.findOne({ _id: propertyId, landlordId: req.userId });
  if (!property) throw new NotFoundError('Property not found');

  // Verify unit belongs to property and landlord
  const unit = await Unit.findOne({ _id: unitId, propertyId, landlordId: req.userId });
  if (!unit) throw new NotFoundError('Unit not found');

  // Verify tenant exists and is a tenant role
  const tenant = await User.findOne({ _id: tenantId, role: 'tenant' });
  if (!tenant) throw new NotFoundError('Tenant not found');

  // Check if unit is already occupied
  if (unit.status === 'occupied') {
    throw new AppError('Unit is already occupied', 409);
  }

  // Check if tenant already has an active tenancy
  const existingTenancy = await Tenancy.findOne({ tenantId, status: 'active' });
  if (existingTenancy) {
    throw new AppError('Tenant already has an active tenancy', 409);
  }

  const tenancy = await Tenancy.create({
    propertyId,
    unitId,
    tenantId,
    startDate: new Date(data.startDate),
    endDate: data.endDate ? new Date(data.endDate) : undefined,
    monthlyRent: data.monthlyRent,
    depositAmount: data.depositAmount,
    depositPaid: data.depositPaid || false,
    paymentDay: data.paymentDay,
    paymentMethod: data.paymentMethod,
    noticePeriod: data.noticePeriod,
    landlordId: req.userId,
  });

  // Update unit status
  unit.status = 'occupied';
  unit.currentTenantId = tenantId;
  await unit.save();

  // Generate initial rent records
  await generateRentRecords(tenancy);

  const populatedTenancy = await Tenancy.findById(tenancy._id)
    .populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber type')
    .populate('tenantId', 'name email mobile');

  res.status(201).json({
    success: true,
    message: 'Tenancy created successfully',
    data: populatedTenancy,
  });
};

async function generateRentRecords(tenancy: any) {
  const startDate = new Date(tenancy.startDate);
  const endDate = tenancy.endDate ? new Date(tenancy.endDate) : new Date(startDate.getFullYear() + 2, 11, 31); // Default 2 years
  const paymentDay = tenancy.paymentDay;

  const records = [];
  let currentDate = new Date(startDate);
  currentDate.setDate(paymentDay);

  // If start date is after payment day, move to next month
  if (currentDate < startDate) {
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  let period = 0;
  while (currentDate <= endDate) {
    const periodStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
    records.push({
      tenancyId: tenancy._id,
      propertyId: tenancy.propertyId,
      unitId: tenancy.unitId,
      tenantId: tenancy.tenantId,
      landlordId: tenancy.landlordId,
      period: periodStr,
      dueDate: new Date(currentDate),
      amount: tenancy.monthlyRent,
      paidAmount: 0,
      status: 'pending',
    });
    currentDate.setMonth(currentDate.getMonth() + 1);
    period++;
  }

  if (records.length > 0) {
    await RentRecord.insertMany(records);
  }
}

export const getTenancies = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page, limit, propertyId, unitId, tenantId, status, search, sort } = querySchema.parse(req.query);

  const filter: any = { landlordId: req.userId };
  if (propertyId) filter.propertyId = new mongoose.Types.ObjectId(propertyId);
  if (unitId) filter.unitId = new mongoose.Types.ObjectId(unitId);
  if (tenantId) filter.tenantId = new mongoose.Types.ObjectId(tenantId);
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { 'propertyId.name': new RegExp(search, 'i') },
      { 'unitId.unitNumber': new RegExp(search, 'i') },
    ];
  }

  const sortOption: any = sort ? { [sort.startsWith('-') ? sort.slice(1) : sort]: sort.startsWith('-') ? -1 : 1 } : { createdAt: -1 };

  const skip = (page - 1) * limit;

  const [tenancies, total] = await Promise.all([
    Tenancy.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('propertyId', 'name address city')
      .populate('unitId', 'unitNumber type')
      .populate('tenantId', 'name email mobile'),
    Tenancy.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: tenancies,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

export const getTenancy = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid tenancy ID', 400);
  }

  const tenancy = await Tenancy.findOne({ _id: id, landlordId: req.userId })
    .populate('propertyId', 'name address city state')
    .populate('unitId', 'unitNumber type floor area bedrooms bathrooms')
    .populate('tenantId', 'name email mobile')
    .populate('documents');

  if (!tenancy) throw new NotFoundError('Tenancy not found');

  // Get rent records
  const rentRecords = await RentRecord.find({ tenancyId: id }).sort({ dueDate: 1 });

  res.json({
    success: true,
    data: {
      ...tenancy.toObject(),
      rentRecords,
    },
  });
};

export const updateTenancy = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = updateTenancySchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid tenancy ID', 400);
  }

  const tenancy = await Tenancy.findOne({ _id: id, landlordId: req.userId });
  if (!tenancy) throw new NotFoundError('Tenancy not found');

  // Handle status changes
  if (data.status && data.status !== tenancy.status) {
    if (data.status === 'ended' || data.status === 'terminated') {
      tenancy.status = data.status;
      tenancy.endDate = data.terminationDate ? new Date(data.terminationDate) : new Date();
      if (data.terminationReason) tenancy.terminationReason = data.terminationReason;

      // Update unit status
      await Unit.findByIdAndUpdate(tenancy.unitId, {
        status: 'vacant',
        currentTenantId: null,
      });
    } else if (data.status === 'active' && tenancy.status !== 'active') {
      // Reactivating
      const unit = await Unit.findById(tenancy.unitId);
      if (unit?.status === 'occupied' && unit.currentTenantId?.toString() !== tenancy.tenantId.toString()) {
        throw new AppError('Unit is already occupied by another tenant', 409);
      }
      tenancy.status = 'active';
      await Unit.findByIdAndUpdate(tenancy.unitId, {
        status: 'occupied',
        currentTenantId: tenancy.tenantId,
      });
    }
  }

  // Update other fields
  if (data.endDate !== undefined) tenancy.endDate = data.endDate ? new Date(data.endDate) : undefined;
  if (data.monthlyRent !== undefined) tenancy.monthlyRent = data.monthlyRent;
  if (data.depositAmount !== undefined) tenancy.depositAmount = data.depositAmount;
  if (data.depositPaid !== undefined) tenancy.depositPaid = data.depositPaid;
  if (data.paymentDay !== undefined) tenancy.paymentDay = data.paymentDay;
  if (data.paymentMethod !== undefined) tenancy.paymentMethod = data.paymentMethod;
  if (data.noticePeriod !== undefined) tenancy.noticePeriod = data.noticePeriod;

  await tenancy.save();

  const updatedTenancy = await Tenancy.findById(id)
    .populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber type')
    .populate('tenantId', 'name email mobile');

  res.json({
    success: true,
    message: 'Tenancy updated successfully',
    data: updatedTenancy,
  });
};

export const endTenancy = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { terminationDate, terminationReason } = z.object({
    terminationDate: z.string().refine(val => !isNaN(Date.parse(val))).optional().or(z.literal('')),
    terminationReason: z.string().max(500).optional(),
  }).parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid tenancy ID', 400);
  }

  const tenancy = await Tenancy.findOne({ _id: id, landlordId: req.userId });
  if (!tenancy) throw new NotFoundError('Tenancy not found');

  if (tenancy.status !== 'active') {
    throw new AppError('Only active tenancies can be ended', 400);
  }

  tenancy.status = 'ended';
  tenancy.endDate = terminationDate ? new Date(terminationDate) : new Date();
  if (terminationReason) tenancy.terminationReason = terminationReason;
  await tenancy.save();

  // Update unit status
  await Unit.findByIdAndUpdate(tenancy.unitId, {
    status: 'vacant',
    currentTenantId: null,
  });

  // Mark future rent records as waived
  await RentRecord.updateMany(
    { tenancyId: id, status: 'pending', dueDate: { $gt: new Date() } },
    { status: 'waived' }
  );

  res.json({
    success: true,
    message: 'Tenancy ended successfully',
  });
};

export const deleteTenancy = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid tenancy ID', 400);
  }

  const tenancy = await Tenancy.findOne({ _id: id, landlordId: req.userId })
    .populate('unitId');

  if (!tenancy) throw new NotFoundError('Tenancy not found');

  if (tenancy.status === 'active') {
    throw new AppError('Cannot delete active tenancy. End it first.', 400);
  }

  // Update unit status if needed
  const unit = tenancy.unitId as any;
  if (unit) {
    await Unit.findByIdAndUpdate(unit._id, { status: 'vacant', currentTenantId: null });
  }

  // Delete associated rent records
  await RentRecord.deleteMany({ tenancyId: id });

  await tenancy.deleteOne();

  res.json({
    success: true,
    message: 'Tenancy deleted successfully',
  });
};

export const getActiveTenancy = async (req: AuthRequest, res: Response): Promise<void> => {
  const tenantId = req.userId;

  const activeTenancy = await Tenancy.findOne({
    tenantId: new mongoose.Types.ObjectId(tenantId),
    status: 'active',
  })
    .populate('propertyId', 'name address city state')
    .populate('unitId', 'unitNumber type floor area bedrooms bathrooms')
    .populate('tenantId', 'name email mobile');

  if (!activeTenancy) {
    res.status(404).json({
      success: false,
      message: 'No active tenancy found',
    });
    return;
  }

  // Get upcoming rent payments
  const upcomingPayments = await RentRecord.find({
    tenancyId: activeTenancy._id,
    status: 'pending',
    dueDate: { $gte: new Date() },
  })
    .sort({ dueDate: 1 })
    .limit(3)
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber');

  res.json({
    success: true,
    data: {
      tenancy: activeTenancy,
      upcomingPayments,
    },
  });
};

export const getTenancyHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page, limit } = querySchema.parse(req.query);

  const filter: any = { landlordId: req.userId };

  const skip = (page - 1) * limit;

  const [tenancies, total] = await Promise.all([
    Tenancy.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('propertyId', 'name address')
      .populate('unitId', 'unitNumber')
      .populate('tenantId', 'name email'),
    Tenancy.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: tenancies,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};