import { Response } from 'express';
import mongoose from 'mongoose';
import { Property } from '../models/Property.js';
import { Unit } from '../models/Unit.js';
import { Tenancy } from '../models/Tenancy.js';
import { RentRecord } from '../models/RentRecord.js';
import { DocumentModel } from '../models/Document.js';
import { AuthRequest } from '../middleware/auth.js';

export const getLandlordDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  const landlordId = new mongoose.Types.ObjectId(req.userId!);
  const now = new Date();
  const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [
    totalProperties,
    totalUnits,
    occupiedUnits,
    activeTenancies,
    rentRecords,
    totalDocuments,
  ] = await Promise.all([
    Property.countDocuments({ landlordId, isActive: true }),
    Unit.countDocuments({ landlordId, isActive: true }),
    Unit.countDocuments({ landlordId, isActive: true, status: 'occupied' }),
    Tenancy.find({ landlordId, status: 'active' }).select('tenantId monthlyRent').lean(),
    RentRecord.find({ landlordId })
      .sort({ dueDate: -1 })
      .populate('propertyId', 'name')
      .populate('unitId', 'unitNumber')
      .populate('tenantId', 'name email mobile')
      .lean(),
    DocumentModel.countDocuments({ uploadedBy: landlordId, isArchived: false }),
  ]);

  const vacantUnits = Math.max(0, totalUnits - occupiedUnits);
  const activeTenantIds = new Set(activeTenancies.map((t) => String(t.tenantId)));
  const activeTenants = activeTenantIds.size;
  const monthlyExpectedRent = activeTenancies.reduce((sum, t) => sum + (t.monthlyRent || 0), 0);

  const thisMonthRecords = rentRecords.filter((r) => r.period === currentPeriod);

  const paidThisMonth = thisMonthRecords
    .filter((r) => r.status === 'paid')
    .reduce((sum, r) => sum + (r.paidAmount || r.amount || 0), 0);
  const paidThisMonthCount = thisMonthRecords.filter((r) => r.status === 'paid').length;

  const pendingThisMonth = thisMonthRecords
    .filter((r) => r.status === 'pending' || r.status === 'partial')
    .reduce((sum, r) => sum + Math.max(0, (r.amount || 0) - (r.paidAmount || 0)), 0);
  const pendingThisMonthCount = thisMonthRecords.filter((r) => r.status === 'pending' || r.status === 'partial').length;

  const overdueThisMonth = rentRecords
    .filter((r) => r.status === 'overdue')
    .reduce((sum, r) => sum + Math.max(0, (r.amount || 0) - (r.paidAmount || 0)), 0);
  const overdueThisMonthCount = rentRecords.filter((r) => r.status === 'overdue').length;

  res.json({
    totalProperties,
    totalUnits,
    occupiedUnits,
    vacantUnits,
    activeTenants,
    monthlyExpectedRent,
    paidThisMonth,
    paidThisMonthCount,
    pendingThisMonth,
    pendingThisMonthCount,
    overdueThisMonth,
    overdueThisMonthCount,
    totalDocuments,
    recentRentRecords: rentRecords.slice(0, 5),
  });
};
