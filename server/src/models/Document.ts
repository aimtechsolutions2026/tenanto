import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';

export interface IDocument extends MongooseDocument {
  name: string;
  category: 'lease' | 'agreement' | 'receipt' | 'notice' | 'correspondence' | 'maintenance' | 'other';
  description?: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  propertyId?: mongoose.Types.ObjectId;
  unitId?: mongoose.Types.ObjectId;
  tenancyId?: mongoose.Types.ObjectId;
  uploadedBy: mongoose.Types.ObjectId;
  visibleTo: ('landlord' | 'tenant')[];
  tags: string[];
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>({
  name: {
    type: String,
    required: [true, 'Document name is required'],
    trim: true,
    maxlength: [200, 'Document name cannot exceed 200 characters'],
  },
  category: {
    type: String,
    enum: ['lease', 'agreement', 'receipt', 'notice', 'correspondence', 'maintenance', 'other'],
    required: [true, 'Category is required'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  fileUrl: {
    type: String,
    required: [true, 'File URL is required'],
  },
  fileSize: {
    type: Number,
    required: [true, 'File size is required'],
    min: [0, 'File size cannot be negative'],
  },
  mimeType: {
    type: String,
    required: [true, 'MIME type is required'],
  },
  propertyId: {
    type: Schema.Types.ObjectId,
    ref: 'Property',
  },
  unitId: {
    type: Schema.Types.ObjectId,
    ref: 'Unit',
  },
  tenancyId: {
    type: Schema.Types.ObjectId,
    ref: 'Tenancy',
  },
  uploadedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader is required'],
  },
  visibleTo: [{
    type: String,
    enum: ['landlord', 'tenant'],
  }],
  tags: [{
    type: String,
    trim: true,
  }],
  isArchived: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
documentSchema.index({ propertyId: 1 });
documentSchema.index({ unitId: 1 });
documentSchema.index({ tenancyId: 1 });
documentSchema.index({ uploadedBy: 1 });
documentSchema.index({ category: 1 });
documentSchema.index({ visibleTo: 1 });
documentSchema.index({ isArchived: 1 });
documentSchema.index({ createdAt: -1 });
documentSchema.index({ name: 'text', description: 'text', tags: 'text' });

export const DocumentModel = mongoose.model<IDocument>('Document', documentSchema);