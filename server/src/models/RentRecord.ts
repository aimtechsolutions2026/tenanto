import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';

export interface IRentRecord extends MongooseDocument {
  tenancyId: mongoose.Types.ObjectId;
  propertyId: mongoose.Types.ObjectId;
  unitId: mongoose.Types.ObjectId;
  tenantId: mongoose.Types.ObjectId;
  landlordId: mongoose.Types.ObjectId;
  period: string; // e.g., "2024-01", "January 2024"
  dueDate: Date;
  amount: number;
  paidAmount: number;
  status: 'pending' | 'paid' | 'overdue' | 'partial' | 'waived';
  paidDate?: Date;
  paymentMethod?: string;
  transactionId?: string;
  receiptUrl?: string;
  notes?: string;
  lateFee?: number;
  createdAt: Date;
  updatedAt: Date;
}

const rentRecordSchema = new Schema<IRentRecord>({
  tenancyId: {
    type: Schema.Types.ObjectId,
    ref: 'Tenancy',
    required: [true, 'Tenancy is required'],
  },
  propertyId: {
    type: Schema.Types.ObjectId,
    ref: 'Property',
    required: [true, 'Property is required'],
  },
  unitId: {
    type: Schema.Types.ObjectId,
    ref: 'Unit',
    required: [true, 'Unit is required'],
  },
  tenantId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Tenant is required'],
  },
  landlordId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Landlord is required'],
  },
  period: {
    type: String,
    required: [true, 'Period is required'],
    trim: true,
    maxlength: [20, 'Period cannot exceed 20 characters'],
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required'],
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative'],
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: [0, 'Paid amount cannot be negative'],
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue', 'partial', 'waived'],
    default: 'pending',
  },
  paidDate: {
    type: Date,
  },
  paymentMethod: {
    type: String,
    trim: true,
    maxlength: [50, 'Payment method cannot exceed 50 characters'],
  },
  transactionId: {
    type: String,
    trim: true,
    maxlength: [100, 'Transaction ID cannot exceed 100 characters'],
  },
  receiptUrl: {
    type: String,
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters'],
  },
  lateFee: {
    type: Number,
    default: 0,
    min: [0, 'Late fee cannot be negative'],
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
rentRecordSchema.index({ tenancyId: 1 });
rentRecordSchema.index({ propertyId: 1 });
rentRecordSchema.index({ unitId: 1 });
rentRecordSchema.index({ tenantId: 1 });
rentRecordSchema.index({ landlordId: 1 });
rentRecordSchema.index({ status: 1 });
rentRecordSchema.index({ dueDate: 1 });
rentRecordSchema.index({ period: 1 });
rentRecordSchema.index({ tenantId: 1, status: 1 });
rentRecordSchema.index({ landlordId: 1, status: 1 });
rentRecordSchema.index({ dueDate: 1, status: 1 });

// Compound unique index to prevent duplicate rent records for same tenancy/period
rentRecordSchema.index({ tenancyId: 1, period: 1 }, { unique: true });

export const RentRecord = mongoose.model<IRentRecord>('RentRecord', rentRecordSchema);