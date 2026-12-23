import { Response } from 'express';
import { Unit, IUnit } from '../models/Unit.js';
import { Property } from '../models/Property.js';
import { Tenancy } from '../models/Tenancy.js';
import { AuthRequest } from '../middleware/auth.js';
import { AppError, NotFoundError } from '../utils/AppError.js';
import { z } from 'zod';
import mongoose from 'mongoose';

const unitTypeEnum = ['studio', '1bhk', '2bhk', '3bhk', '4bhk', 'office', 'shop', 'warehouse', 'other'] as const;

const createUnitSchema = z.object({
  propertyId: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid property ID'),
  unitNumber: z.string().min(1, 'Unit number is required').max(20),
  type: z.enum(unitTypeEnum),
  floor: z.number().min(0).max(200).optional(),
  area: z.number().min(0).optional(),
  bedrooms: z.number().min(0).max(20).optional(),
  bathrooms: z.number().min(0).max(20).optional(),
  furnishingStatus: z.enum(['unfurnished', 'semi-furnished', 'fully-furnished']).default('unfurnished'),
  monthlyRent: z.number().min(0, 'Monthly rent is required'),
  depositAmount: z.number().min(0).optional(),
  amenities: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
});

const updateUnitSchema = createUnitSchema.partial().omit({ propertyId: true });

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  propertyId: z.string().optional(),
  status: z.enum(['vacant', 'occupied', 'maintenance', 'reserved']).optional(),
  type: z.enum(unitTypeEnum).optional(),
  search: z.string().optional(),
  sort: z.string().optional(),
});

export const createUnit = async (req: AuthRequest, res: Response): Promise<void> => {
  const data = createUnitSchema.parse(req.body);

  // Verify property belongs to user
  const property = await Property.findOne({ _id: data.propertyId, landlordId: req.userId });
  if (!property) throw new NotFoundError('Property not found');

  // Check if unit number already exists for this property
  const existingUnit = await Unit.findOne({ propertyId: data.propertyId, unitNumber: data.unitNumber });
  if (existingUnit) throw new AppError('Unit number already exists for this property', 409);

  const unit = await Unit.create({
    ...data,
    landlordId: req.userId,
    status: 'vacant',
    isActive: true,
  });

  res.status(201).json({
    success: true,
    message: 'Unit created successfully',
    data: unit,
  });
};

export const getUnits = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page, limit, propertyId, status, type, search, sort } = querySchema.parse(req.query);

  const filter: any = { landlordId: req.userId };
  if (propertyId) filter.propertyId = new mongoose.Types.ObjectId(propertyId);
  if (status) filter.status = status;
  if (type) filter.type = type;
  if (search) {
    filter.$or = [
      { unitNumber: new RegExp(search, 'i') },
      { 'propertyId.name': new RegExp(search, 'i') },
    ];
  }

  const sortOption: any = sort ? { [sort.startsWith('-') ? sort.slice(1) : sort]: sort.startsWith('-') ? -1 : 1 } : { unitNumber: 1 };

  const skip = (page - 1) * limit;

  const [units, total] = await Promise.all([
    Unit.find(filter).sort(sortOption).skip(skip).limit(limit).populate('propertyId', 'name'),
    Unit.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: units,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

export const getUnit = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid unit ID', 400);
  }

  const unit = await Unit.findOne({ _id: id, landlordId: req.userId }).populate('propertyId', 'name address');
  if (!unit) throw new NotFoundError('Unit not found');

  // Get current tenancy if occupied
  let tenancy = null;
  if (unit.status === 'occupied' && unit.currentTenantId) {
    tenancy = await Tenancy.findOne({ unitId: id, status: 'active' })
      .populate('tenantId', 'name email mobile');
  }

  res.json({
    success: true,
    data: {
      ...unit.toObject(),
      tenancy,
    },
  });
};

export const updateUnit = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = updateUnitSchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid unit ID', 400);
  }

  const unit = await Unit.findOne({ _id: id, landlordId: req.userId });
  if (!unit) throw new NotFoundError('Unit not found');

  // Check unit number uniqueness if changed
  if (data.unitNumber && data.unitNumber !== unit.unitNumber) {
    const existing = await Unit.findOne({ propertyId: unit.propertyId, unitNumber: data.unitNumber });
    if (existing) throw new AppError('Unit number already exists for this property', 409);
  }

  const updatedUnit = await Unit.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true, runValidators: true }
  ).populate('propertyId', 'name address');

  res.json({
    success: true,
    message: 'Unit updated successfully',
    data: updatedUnit,
  });
};

export const deleteUnit = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid unit ID', 400);
  }

  const unit = await Unit.findOne({ _id: id, landlordId: req.userId });
  if (!unit) throw new NotFoundError('Unit not found');

  if (unit.status === 'occupied') {
    throw new AppError('Cannot delete occupied unit. End tenancy first.', 400);
  }

  await Unit.findByIdAndDelete(id);

  res.json({
    success: true,
    message: 'Unit deleted successfully',
  });
};

export const updateUnitStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { status } = z.object({
    status: z.enum(['vacant', 'occupied', 'maintenance', 'reserved']),
  }).parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid unit ID', 400);
  }

  const unit = await Unit.findOne({ _id: id, landlordId: req.userId });
  if (!unit) throw new NotFoundError('Unit not found');

  unit.status = status;
  await unit.save();

  res.json({
    success: true,
    message: 'Unit status updated successfully',
    data: unit,
  });
};