import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';

export interface IProperty extends MongooseDocument {
  name: string;
  propertyType: 'apartment' | 'house' | 'commercial' | 'land' | 'other';
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  description?: string;
  amenities: string[];
  images: string[];
  landlordId: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const propertySchema = new Schema<IProperty>({
  name: {
    type: String,
    required: [true, 'Property name is required'],
    trim: true,
    maxlength: [100, 'Property name cannot exceed 100 characters'],
  },
  propertyType: {
    type: String,
    enum: ['apartment', 'house', 'commercial', 'land', 'other'],
    required: [true, 'Property type is required'],
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true,
    maxlength: [200, 'Address cannot exceed 200 characters'],
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true,
    maxlength: [50, 'City cannot exceed 50 characters'],
  },
  state: {
    type: String,
    required: [true, 'State is required'],
    trim: true,
    maxlength: [50, 'State cannot exceed 50 characters'],
  },
  postalCode: {
    type: String,
    required: [true, 'Postal code is required'],
    trim: true,
    maxlength: [20, 'Postal code cannot exceed 20 characters'],
  },
  country: {
    type: String,
    required: [true, 'Country is required'],
    trim: true,
    default: 'India',
  },
  description: {
    type: String,
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
  },
  amenities: [{
    type: String,
    trim: true,
  }],
  images: [{
    type: String,
  }],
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

// Virtual for units
propertySchema.virtual('units', {
  ref: 'Unit',
  localField: '_id',
  foreignField: 'propertyId',
});

// Indexes
propertySchema.index({ landlordId: 1 });
propertySchema.index({ city: 1, state: 1 });
propertySchema.index({ propertyType: 1 });
propertySchema.index({ isActive: 1 });
propertySchema.index({ name: 'text', address: 'text', city: 'text' });

export const Property = mongoose.model<IProperty>('Property', propertySchema);