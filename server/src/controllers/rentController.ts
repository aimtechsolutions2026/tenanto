import { Response } from 'express';
import { RentRecord } from '../models/RentRecord.js';
import { Tenancy } from '../models/Tenancy.js';
import { Unit } from '../models/Unit.js';
import { Property } from '../models/Property.js';
import { AuthRequest } from '../middleware/auth.js';
import { AppError, NotFoundError } from '../utils/AppError.js';
import { z } from 'zod';
import mongoose from 'mongoose';

const updateRentRecordSchema = z.object({
  paidAmount: z.number().min(0).optional(),
  status: z.enum(['pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
  paidDate: z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid paid date').optional().or(z.literal('')),
  paymentMethod: z.string().max(50).optional(),
  transactionId: z.string().max(100).optional(),
  receiptUrl: z.string().url().optional().or(z.literal('')),
  notes: z.string().max(500).optional(),
  lateFee: z.number().min(0).optional(),
});

const formatRentRecord = (doc: any) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: true }) : doc;
  const property = obj.propertyId && typeof obj.propertyId === 'object' ? { ...obj.propertyId, id: String(obj.propertyId._id || obj.propertyId.id) } : undefined;
  const unit = obj.unitId && typeof obj.unitId === 'object' ? { ...obj.unitId, id: String(obj.unitId._id || obj.unitId.id) } : undefined;
  const tenant = obj.tenantId && typeof obj.tenantId === 'object' ? { ...obj.tenantId, id: String(obj.tenantId._id || obj.tenantId.id) } : undefined;
  const tenancyObj = obj.tenancyId && typeof obj.tenancyId === 'object' ? obj.tenancyId : {};

  return {
    ...obj,
    id: String(obj._id || obj.id),
    billingMonth: obj.period,
    amountDue: obj.amount,
    amountPaid: obj.paidAmount ?? 0,
    paymentDate: obj.paidDate,
    remarks: obj.notes,
    tenancy: {
      ...tenancyObj,
      id: tenancyObj._id ? String(tenancyObj._id) : String(obj.tenancyId || ''),
      property,
      unit,
      tenant,
    },
  };
};

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenantId: z.string().optional(),
  tenancyId: z.string().optional(),
  month: z.string().optional(),
  search: z.string().optional(),
  status: z.enum(['all', 'pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sort: z.string().optional(),
});

const bulkUpdateSchema = z.object({
  records: z.array(z.object({
    id: z.string().refine(val => mongoose.Types.ObjectId.isValid(val), 'Invalid record ID'),
    paidAmount: z.number().min(0).optional(),
    status: z.enum(['pending', 'paid', 'overdue', 'partial', 'waived']).optional(),
    paidDate: z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid paid date').optional().or(z.literal('')),
    paymentMethod: z.string().max(50).optional(),
    transactionId: z.string().max(100).optional(),
    notes: z.string().max(500).optional(),
  })).min(1),
});

export const getRentRecords = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page, limit, propertyId, unitId, tenantId, tenancyId, month, status, startDate, endDate, sort } = querySchema.parse(req.query);

  const filter: any = { landlordId: req.userId };
  if (propertyId && mongoose.Types.ObjectId.isValid(propertyId)) filter.propertyId = new mongoose.Types.ObjectId(propertyId);
  if (unitId && mongoose.Types.ObjectId.isValid(unitId)) filter.unitId = new mongoose.Types.ObjectId(unitId);
  if (tenantId && mongoose.Types.ObjectId.isValid(tenantId)) filter.tenantId = new mongoose.Types.ObjectId(tenantId);
  if (tenancyId && mongoose.Types.ObjectId.isValid(tenancyId)) filter.tenancyId = new mongoose.Types.ObjectId(tenancyId);
  if (month) filter.period = month;
  if (status && status !== 'all') filter.status = status;
  if (startDate || endDate) {
    filter.dueDate = {};
    if (startDate) filter.dueDate.$gte = new Date(startDate);
    if (endDate) filter.dueDate.$lte = new Date(endDate);
  }

  const sortOption: any = sort ? { [sort.startsWith('-') ? sort.slice(1) : sort]: sort.startsWith('-') ? -1 : 1 } : { dueDate: -1 };

  const skip = (page - 1) * limit;

  const [records, total] = await Promise.all([
    RentRecord.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('propertyId', 'name address')
      .populate('unitId', 'unitNumber')
      .populate('tenantId', 'name email mobile')
      .populate('tenancyId', 'startDate endDate status'),
    RentRecord.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: records.map(formatRentRecord),
    total,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

export const getRentRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid rent record ID', 400);
  }

  const record = await RentRecord.findOne({ _id: id, landlordId: req.userId })
    .populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber type')
    .populate('tenantId', 'name email mobile')
    .populate('tenancyId', 'startDate endDate monthlyRent paymentDay');

  if (!record) throw new NotFoundError('Rent record not found');

  res.json({
    success: true,
    data: record,
  });
};

export const updateRentRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = updateRentRecordSchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid rent record ID', 400);
  }

  const record = await RentRecord.findOne({ _id: id, landlordId: req.userId });
  if (!record) throw new NotFoundError('Rent record not found');

  // Handle payment
  if (data.paidAmount !== undefined && data.paidAmount > 0) {
    record.paidAmount = data.paidAmount;
    if (data.paidAmount >= record.amount) {
      record.status = 'paid';
      record.paidAmount = record.amount;
    } else {
      record.status = 'partial';
    }
  }

  if (data.status) record.status = data.status;
  if (data.paidDate) record.paidDate = new Date(data.paidDate);
  if (data.paymentMethod) record.paymentMethod = data.paymentMethod;
  if (data.transactionId) record.transactionId = data.transactionId;
  if (data.receiptUrl) record.receiptUrl = data.receiptUrl;
  if (data.notes) record.notes = data.notes;
  if (data.lateFee !== undefined) record.lateFee = data.lateFee;

  // Set paid date if status changed to paid and not already set
  if (record.status === 'paid' && !record.paidDate) {
    record.paidDate = new Date();
  }

  await record.save();

  const updatedRecord = await RentRecord.findById(id)
    .populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber')
    .populate('tenantId', 'name email mobile');

  res.json({
    success: true,
    message: 'Rent record updated successfully',
    data: updatedRecord,
  });
};

export const bulkUpdateRentRecords = async (req: AuthRequest, res: Response): Promise<void> => {
  const { records } = bulkUpdateSchema.parse(req.body);

  const results = [];
  for (const update of records) {
    const record = await RentRecord.findOne({ _id: update.id, landlordId: req.userId });
    if (!record) {
      results.push({ id: update.id, success: false, error: 'Record not found' });
      continue;
    }

    if (update.paidAmount !== undefined) {
      record.paidAmount = update.paidAmount;
      if (update.paidAmount >= record.amount) {
        record.status = 'paid';
        record.paidAmount = record.amount;
      } else {
        record.status = 'partial';
      }
    }

    if (update.status) record.status = update.status;
    if (update.paidDate) record.paidDate = new Date(update.paidDate);
    if (update.paymentMethod) record.paymentMethod = update.paymentMethod;
    if (update.transactionId) record.transactionId = update.transactionId;
    if (update.notes) record.notes = update.notes;

    if (record.status === 'paid' && !record.paidDate) {
      record.paidDate = new Date();
    }

    await record.save();
    results.push({ id: update.id, success: true });
  }

  res.json({
    success: true,
    message: 'Bulk update completed',
    data: results,
  });
};

export const getRentSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [
    totalPending,
    totalOverdue,
    totalPaidThisMonth,
    totalPaidAllTime,
    upcomingCount,
    overdueAmount,
  ] = await Promise.all([
    RentRecord.countDocuments({ landlordId: req.userId, status: 'pending' }),
    RentRecord.countDocuments({ landlordId: req.userId, status: 'overdue' }),
    RentRecord.aggregate([
      { $match: { landlordId: new mongoose.Types.ObjectId(req.userId!), status: 'paid', paidDate: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    RentRecord.aggregate([
      { $match: { landlordId: new mongoose.Types.ObjectId(req.userId!), status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    RentRecord.countDocuments({ landlordId: req.userId, status: 'pending', dueDate: { $gte: now } }),
    RentRecord.aggregate([
      { $match: { landlordId: new mongoose.Types.ObjectId(req.userId!), status: 'overdue' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      pendingCount: totalPending,
      overdueCount: totalOverdue,
      paidThisMonth: totalPaidThisMonth[0]?.total || 0,
      totalPaid: totalPaidAllTime[0]?.total || 0,
      upcomingCount,
      overdueAmount: overdueAmount[0]?.total || 0,
    },
  });
};

export const getUpcomingPayments = async (req: AuthRequest, res: Response): Promise<void> => {
  const { limit = 5 } = req.query;
  const now = new Date();

  const records = await RentRecord.find({
    landlordId: req.userId,
    status: 'pending',
    dueDate: { $gte: now },
  })
    .sort({ dueDate: 1 })
    .limit(parseInt(limit as string))
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber')
    .populate('tenantId', 'name email mobile');

  res.json({
    success: true,
    data: records,
  });
};

export const getOverduePayments = async (req: AuthRequest, res: Response): Promise<void> => {
  const now = new Date();

  const records = await RentRecord.find({
    landlordId: req.userId,
    status: 'overdue',
  })
    .sort({ dueDate: 1 })
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber')
    .populate('tenantId', 'name email mobile');

  res.json({
    success: true,
    data: records,
  });
};

export const markOverduePayments = async (req: AuthRequest, res: Response): Promise<void> => {
  const now = new Date();

  const result = await RentRecord.updateMany(
    {
      landlordId: req.userId,
      status: 'pending',
      dueDate: { $lt: now },
    },
    { status: 'overdue' }
  );

  res.json({
    success: true,
    message: `Marked ${result.modifiedCount} payments as overdue`,
    data: { modifiedCount: result.modifiedCount },
  });
};