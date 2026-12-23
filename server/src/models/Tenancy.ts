import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';

export interface ITenancy extends MongooseDocument {
  propertyId: mongoose.Types.ObjectId;
  unitId: mongoose.Types.ObjectId;
  tenantId: mongoose.Types.ObjectId;
  landlordId: mongoose.Types.ObjectId;
  startDate: Date;
  endDate?: Date;
  monthlyRent: number;
  depositAmount?: number;
  depositPaid: boolean;
  paymentDay: number; // Day of month rent is due (1-31)
  paymentMethod?: string;
  status: 'active' | 'ended' | 'terminated' | 'pending';
  noticePeriod?: number; // in days
  terminationDate?: Date;
  terminationReason?: string;
  documents: mongoose.Types.ObjectId[]; // Document IDs
  createdAt: Date;
  updatedAt: Date;
}

const tenancySchema = new Schema<ITenancy>({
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
  startDate: {
    type: Date,
    required: [true, 'Start date is required'],
  },
  endDate: {
    type: Date,
  },
  monthlyRent: {
    type: Number,
    required: [true, 'Monthly rent is required'],
    min: [0, 'Rent cannot be negative'],
  },
  depositAmount: {
    type: Number,
    min: [0, 'Deposit cannot be negative'],
  },
  depositPaid: {
    type: Boolean,
    default: false,
  },
  paymentDay: {
    type: Number,
    required: [true, 'Payment day is required'],
    min: [1, 'Payment day must be between 1 and 31'],
    max: [31, 'Payment day must be between 1 and 31'],
    default: 1,
  },
  paymentMethod: {
    type: String,
    trim: true,
    maxlength: [50, 'Payment method cannot exceed 50 characters'],
  },
  status: {
    type: String,
    enum: ['active', 'ended', 'terminated', 'pending'],
    default: 'active',
  },
  noticePeriod: {
    type: Number,
    min: [0, 'Notice period cannot be negative'],
    default: 30,
  },
  terminationDate: {
    type: Date,
  },
  terminationReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Termination reason cannot exceed 500 characters'],
  },
  documents: [{
    type: Schema.Types.ObjectId,
    ref: 'Document',
  }],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Virtual for rent records
tenancySchema.virtual('rentRecords', {
  ref: 'RentRecord',
  localField: '_id',
  foreignField: 'tenancyId',
});

// Indexes
tenancySchema.index({ propertyId: 1 });
tenancySchema.index({ unitId: 1 });
tenancySchema.index({ tenantId: 1 });
tenancySchema.index({ landlordId: 1 });
tenancySchema.index({ status: 1 });
tenancySchema.index({ startDate: 1, endDate: 1 });
tenancySchema.index({ tenantId: 1, status: 1 });
tenancySchema.index({ unitId: 1, status: 1 });

export const Tenancy = mongoose.model<ITenancy>('Tenancy', tenancySchema);