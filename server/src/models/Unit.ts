import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';

export interface IUnit extends MongooseDocument {
  propertyId: mongoose.Types.ObjectId;
  unitNumber: string;
  type: 'studio' | '1bhk' | '2bhk' | '3bhk' | '4bhk' | 'office' | 'shop' | 'warehouse' | 'other';
  floor?: number;
  area?: number; // in sq ft
  bedrooms?: number;
  bathrooms?: number;
  furnishingStatus: 'unfurnished' | 'semi-furnished' | 'fully-furnished';
  monthlyRent: number;
  depositAmount?: number;
  amenities: string[];
  images: string[];
  status: 'vacant' | 'occupied' | 'maintenance' | 'reserved';
  currentTenantId?: mongoose.Types.ObjectId;
  landlordId: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const unitSchema = new Schema<IUnit>({
  propertyId: {
    type: Schema.Types.ObjectId,
    ref: 'Property',
    required: [true, 'Property is required'],
  },
  unitNumber: {
    type: String,
    required: [true, 'Unit number is required'],
    trim: true,
    maxlength: [20, 'Unit number cannot exceed 20 characters'],
  },
  type: {
    type: String,
    enum: ['studio', '1bhk', '2bhk', '3bhk', '4bhk', 'office', 'shop', 'warehouse', 'other'],
    required: [true, 'Unit type is required'],
  },
  floor: {
    type: Number,
    min: [0, 'Floor cannot be negative'],
    max: [200, 'Floor cannot exceed 200'],
  },
  area: {
    type: Number,
    min: [0, 'Area cannot be negative'],
  },
  bedrooms: {
    type: Number,
    min: [0, 'Bedrooms cannot be negative'],
    max: [20, 'Bedrooms cannot exceed 20'],
  },
  bathrooms: {
    type: Number,
    min: [0, 'Bathrooms cannot be negative'],
    max: [20, 'Bathrooms cannot exceed 20'],
  },
  furnishingStatus: {
    type: String,
    enum: ['unfurnished', 'semi-furnished', 'fully-furnished'],
    default: 'unfurnished',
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
  amenities: [{
    type: String,
    trim: true,
  }],
  images: [{
    type: String,
  }],
  status: {
    type: String,
    enum: ['vacant', 'occupied', 'maintenance', 'reserved'],
    default: 'vacant',
  },
  currentTenantId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  landlordId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Landlord is required'],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Virtual for tenancies
unitSchema.virtual('tenancies', {
  ref: 'Tenancy',
  localField: '_id',
  foreignField: 'unitId',
});

// Indexes
unitSchema.index({ propertyId: 1 });
unitSchema.index({ landlordId: 1 });
unitSchema.index({ status: 1 });
unitSchema.index({ currentTenantId: 1 });
unitSchema.index({ propertyId: 1, unitNumber: 1 }, { unique: true });

export const Unit = mongoose.model<IUnit>('Unit', unitSchema);