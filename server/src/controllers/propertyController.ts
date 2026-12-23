import { Response } from 'express';
import { Property, IProperty } from '../models/Property.js';
import { Unit } from '../models/Unit.js';
import { AuthRequest } from '../middleware/auth.js';
import { AppError, NotFoundError } from '../utils/AppError.js';
import { z } from 'zod';
import mongoose from 'mongoose';

const createPropertySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  propertyType: z.enum(['apartment', 'house', 'commercial', 'land', 'other']),
  address: z.string().min(1, 'Address is required').max(200),
  city: z.string().min(1, 'City is required').max(50),
  state: z.string().min(1, 'State is required').max(50),
  postalCode: z.string().min(1, 'Postal code is required').max(20),
  country: z.string().max(50).default('India'),
  description: z.string().max(2000).optional(),
  amenities: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
});

const updatePropertySchema = createPropertySchema.partial();

const formatProperty = (doc: any) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: true }) : doc;
  return {
    ...obj,
    id: String(obj._id || obj.id),
    type: obj.propertyType || obj.type || 'other',
    status: obj.isActive === false ? 'archived' : 'active',
  };
};

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  search: z.string().optional(),
  propertyType: z.enum(['apartment', 'house', 'commercial', 'land', 'other']).optional(),
  status: z.enum(['all', 'active', 'archived']).optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  sort: z.string().optional(),
});

export const createProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  const data = createPropertySchema.parse(req.body);

  const property = await Property.create({
    ...data,
    landlordId: req.userId,
  });

  res.status(201).json({
    success: true,
    message: 'Property created successfully',
    data: property,
  });
};

export const getProperties = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page, limit, search, propertyType, status, city, state, isActive, sort } = querySchema.parse(req.query);

  const filter: any = { landlordId: req.userId };
  if (propertyType) filter.propertyType = propertyType;
  if (city) filter.city = new RegExp(city, 'i');
  if (state) filter.state = new RegExp(state, 'i');
  if (isActive !== undefined) {
    filter.isActive = isActive;
  } else if (status === 'active') {
    filter.isActive = true;
  } else if (status === 'archived') {
    filter.isActive = false;
  }
  if (search) {
    filter.$or = [
      { name: new RegExp(search, 'i') },
      { address: new RegExp(search, 'i') },
      { city: new RegExp(search, 'i') },
    ];
  }

  const sortOption: any = sort ? { [sort.startsWith('-') ? sort.slice(1) : sort]: sort.startsWith('-') ? -1 : 1 } : { createdAt: -1 };

  const skip = (page - 1) * limit;

  const [properties, total] = await Promise.all([
    Property.find(filter).sort(sortOption).skip(skip).limit(limit),
    Property.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: properties.map(formatProperty),
    total,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

export const getProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID', 400);
  }

  const property = await Property.findOne({ _id: new mongoose.Types.ObjectId(id), landlordId: req.userId });
  if (!property) throw new NotFoundError('Property not found');

  // Get units for this property
  const units = await Unit.find({ propertyId: new mongoose.Types.ObjectId(id), isActive: true });

  res.json({
    success: true,
    data: {
      ...formatProperty(property),
      units,
    },
  });
};

export const getPropertyUnits = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID', 400);
  }

  const property = await Property.findOne({ _id: new mongoose.Types.ObjectId(id), landlordId: req.userId });
  if (!property) throw new NotFoundError('Property not found');

  const { Tenancy } = await import('../models/Tenancy.js');
  const [units, activeTenancies] = await Promise.all([
    Unit.find({ propertyId: new mongoose.Types.ObjectId(id), isActive: true }).sort({ unitNumber: 1 }),
    Tenancy.find({ propertyId: new mongoose.Types.ObjectId(id), status: 'active' })
      .populate('tenantId', 'name email mobile')
      .lean(),
  ]);

  const tenancyByUnit = new Map<string, any>();
  for (const t of activeTenancies) {
    tenancyByUnit.set(String(t.unitId), {
      ...t,
      id: String(t._id),
      tenant: t.tenantId,
    });
  }

  const data = units.map((u) => {
    const obj = u.toObject({ virtuals: true });
    return {
      ...obj,
      id: String(obj._id),
      tenancy: tenancyByUnit.get(String(obj._id)) || null,
    };
  });

  res.json({
    success: true,
    data,
    total: data.length,
  });
};

export const updateProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = updatePropertySchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID', 400);
  }

  const property = await Property.findOneAndUpdate(
    { _id: new mongoose.Types.ObjectId(id), landlordId: req.userId },
    { $set: data },
    { new: true, runValidators: true }
  );

  if (!property) throw new NotFoundError('Property not found');

  res.json({
    success: true,
    message: 'Property updated successfully',
    data: property,
  });
};

export const deleteProperty = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID', 400);
  }

  // Check if property has units
  const unitCount = await Unit.countDocuments({ propertyId: new mongoose.Types.ObjectId(id) });
  if (unitCount > 0) {
    throw new AppError('Cannot delete property with existing units. Delete units first.', 400);
  }

  const property = await Property.findOneAndDelete({ _id: new mongoose.Types.ObjectId(id), landlordId: req.userId });
  if (!property) throw new NotFoundError('Property not found');

  res.json({
    success: true,
    message: 'Property deleted successfully',
  });
};

export const getPropertyStats = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID', 400);
  }

  const property = await Property.findOne({ _id: new mongoose.Types.ObjectId(id), landlordId: req.userId });
  if (!property) throw new NotFoundError('Property not found');

  const [totalUnits, occupiedUnits, vacantUnits, maintenanceUnits] = await Promise.all([
    Unit.countDocuments({ propertyId: new mongoose.Types.ObjectId(id), isActive: true }),
    Unit.countDocuments({ propertyId: new mongoose.Types.ObjectId(id), status: 'occupied', isActive: true }),
    Unit.countDocuments({ propertyId: new mongoose.Types.ObjectId(id), status: 'vacant', isActive: true }),
    Unit.countDocuments({ propertyId: new mongoose.Types.ObjectId(id), status: 'maintenance', isActive: true }),
  ]);

  res.json({
    success: true,
    data: {
      totalUnits,
      occupiedUnits,
      vacantUnits,
      maintenanceUnits,
      occupancyRate: totalUnits > 0 ? ((occupiedUnits / totalUnits) * 100).toFixed(1) : 0,
    },
  });
};