import { Response } from 'express';
import { DocumentModel } from '../models/Document.js';
import { RentRecord } from '../models/RentRecord.js';
import { User } from '../models/User.js';
import { AuthRequest } from '../middleware/auth.js';
import { AppError, NotFoundError, ValidationError } from '../utils/AppError.js';
import { z } from 'zod';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

const documentCategoryEnum = ['lease', 'agreement', 'receipt', 'notice', 'correspondence', 'maintenance', 'other'] as const;

const createDocumentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.enum(documentCategoryEnum),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenancyId: z.string().optional(),
  description: z.string().optional(),
  fileSize: z.number().min(1, 'File size is required'),
  mimeType: z.string().min(1, 'MIME type is required'),
  fileUrl: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
});

const formatDocument = (doc: any) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: true }) : doc;
  const visibleTo: string[] = Array.isArray(obj.visibleTo) ? obj.visibleTo : [];
  return {
    ...obj,
    id: String(obj._id || obj.id),
    originalName: obj.name,
    url: obj.fileUrl,
    size: obj.fileSize,
    visibility: visibleTo.includes('tenant') ? 'shared_with_tenant' : 'landlord_only',
  };
};

const querySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  category: z.enum(['all', ...documentCategoryEnum]).optional(),
  visibility: z.enum(['all', 'landlord_only', 'shared_with_tenant']).optional(),
  propertyId: z.string().optional(),
  unitId: z.string().optional(),
  tenancyId: z.string().optional(),
  search: z.string().optional(),
  isArchived: z.coerce.boolean().optional(),
});

const updateDocumentSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  category: z.enum(documentCategoryEnum).optional(),
  description: z.string().max(1000).optional(),
  tags: z.array(z.string()).optional(),
  isArchived: z.boolean().optional(),
});

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Helper to convert buffer to readable stream for Cloudinary
const bufferToStream = (buffer: Buffer): Readable => {
  const readable = new Readable();
  readable.push(buffer);
  readable.push(null);
  return readable;
};

export const getDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page, limit, category, visibility, propertyId, unitId, tenancyId, search, isArchived } = querySchema.parse(req.query);

  const filter: any = { uploadedBy: req.userId };
  if (category && category !== 'all') filter.category = category;
  if (visibility === 'shared_with_tenant') filter.visibleTo = 'tenant';
  if (visibility === 'landlord_only') filter.visibleTo = { $ne: 'tenant' };
  if (propertyId && mongoose.Types.ObjectId.isValid(propertyId)) filter.propertyId = new mongoose.Types.ObjectId(propertyId);
  if (unitId && mongoose.Types.ObjectId.isValid(unitId)) filter.unitId = new mongoose.Types.ObjectId(unitId);
  if (tenancyId && mongoose.Types.ObjectId.isValid(tenancyId)) filter.tenancyId = new mongoose.Types.ObjectId(tenancyId);
  if (isArchived !== undefined) filter.isArchived = isArchived;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [documents, total] = await Promise.all([
    DocumentModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('propertyId', 'name')
      .populate('unitId', 'unitNumber')
      .populate('tenancyId', 'tenantId'),
    DocumentModel.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: documents.map(formatDocument),
    total,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

export const getDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid document ID', 400);
  }

  const document = await DocumentModel.findOne({ _id: id, uploadedBy: req.userId })
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber')
    .populate('tenancyId', 'tenantId');

  if (!document) throw new NotFoundError('Document not found');

  res.json({
    success: true,
    data: document,
  });
};

export const uploadDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, category, propertyId, unitId, tenancyId, description, tags } = createDocumentSchema.parse(req.body);

  if (!req.file) {
    throw new ValidationError('No file uploaded');
  }

  let uploadResult;
  try {
    const fileBuffer = req.file.buffer;
    const fileName = req.file.originalname;
    const mimeType = req.file.mimetype;

    uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `tenanto/documents/${req.userId}`,
          resource_type: 'auto',
          public_id: `${Date.now()}-${fileName.replace(/\.[^/.]+$/, '')}`,
          content_type: mimeType,
          transformation: {
            quality: 'auto',
            fetch_format: 'auto',
          },
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      bufferToStream(fileBuffer).pipe(uploadStream);
    });
  } catch (error) {
    throw new AppError(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`, 500);
  }

  const document = await DocumentModel.create({
    name,
    category,
    propertyId: propertyId ? new mongoose.Types.ObjectId(propertyId) : undefined,
    unitId: unitId ? new mongoose.Types.ObjectId(unitId) : undefined,
    tenancyId: tenancyId ? new mongoose.Types.ObjectId(tenancyId) : undefined,
    uploadedBy: req.userId,
    visibleTo: ['landlord'],
    description,
    fileUrl: uploadResult.secure_url,
    fileSize: req.file.size,
    mimeType: req.file.mimetype,
    tags: tags || [],
  });

  res.status(201).json({
    success: true,
    message: 'Document uploaded successfully',
    data: document,
  });
};

export const updateDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const data = updateDocumentSchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid document ID', 400);
  }

  const document = await DocumentModel.findOne({ _id: id, uploadedBy: req.userId });
  if (!document) throw new NotFoundError('Document not found');

  Object.assign(document, data);
  await document.save();

  res.json({
    success: true,
    message: 'Document updated successfully',
    data: document,
  });
};

export const deleteDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid document ID', 400);
  }

  const document = await DocumentModel.findOne({ _id: id, uploadedBy: req.userId });
  if (!document) throw new NotFoundError('Document not found');

  // Delete from Cloudinary
  if (document.fileUrl) {
    try {
      const parts = document.fileUrl.split('/');
      const publicId = parts.pop()?.split('.')[0];
      if (publicId) {
        await cloudinary.uploader.destroy(publicId);
      }
    } catch (error) {
      // Log error but continue with deletion
      console.error('Failed to delete from Cloudinary:', error);
    }
  }

  await document.deleteOne();

  res.json({
    success: true,
    message: 'Document deleted successfully',
  });
};

export const downloadDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid document ID', 400);
  }

  const document = await DocumentModel.findOne({ _id: id, uploadedBy: req.userId });
  if (!document) throw new NotFoundError('Document not found');

  // Return the file URL for download
  res.json({
    success: true,
    data: {
      fileUrl: document.fileUrl,
      name: document.name,
      mimeType: document.mimeType,
      fileSize: document.fileSize,
    },
  });
};

export const getDocumentsByContext = async (req: AuthRequest, res: Response): Promise<void> => {
  const { propertyId, unitId } = req.params;

  if (!propertyId && !unitId) {
    throw new AppError('Valid propertyId or unitId is required', 400);
  }

  const filter: any = { uploadedBy: req.userId };
  if (propertyId) filter.propertyId = new mongoose.Types.ObjectId(propertyId);
  if (unitId) filter.unitId = new mongoose.Types.ObjectId(unitId);

  const documents = await DocumentModel.find(filter)
    .sort({ createdAt: -1 })
    .populate('propertyId', 'name')
    .populate('unitId', 'unitNumber');

  res.json({
    success: true,
    data: documents,
  });
};

export const getDocumentsForTenant = async (req: AuthRequest, res: Response): Promise<void> => {
  const { tenantId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(tenantId)) {
    throw new AppError('Invalid tenant ID', 400);
  }

  // Verify tenant belongs to this landlord
  const tenant = await User.findOne({ _id: tenantId, landlordId: req.userId, role: 'tenant' });
  if (!tenant) throw new NotFoundError('Tenant not found');

  // Find tenancies for this tenant
  const { Tenancy } = await import('../models/Tenancy.js');
  const tenancies = await Tenancy.find({ tenantId: new mongoose.Types.ObjectId(tenantId) }).select('_id');

  const tenancyIds = tenancies.map((t: any) => t._id);

  const documents = await DocumentModel.find({
    tenancyId: { $in: tenancyIds },
  })
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: documents,
  });
};

export const generateRentReceipt = async (req: AuthRequest, res: Response): Promise<void> => {
  const { recordId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(recordId)) {
    throw new AppError('Invalid rent record ID', 400);
  }

  const record = await RentRecord.findOne({ _id: recordId, landlordId: req.userId })
    .populate('propertyId', 'name address')
    .populate('unitId', 'unitNumber')
    .lean();

  if (!record || record.status !== 'paid') {
    throw new NotFoundError('Paid rent record not found');
  }

  // Create a JSON receipt document
  const receiptData = {
    paymentDate: record.paidDate ? new Date(record.paidDate).toISOString() : new Date().toISOString(),
    amount: record.paidAmount,
    dueDate: record.dueDate ? new Date(record.dueDate).toISOString() : new Date().toISOString(),
    paymentMethod: record.paymentMethod,
    property: (record as any)?.propertyId?.name || 'Unknown Property',
    unit: (record as any)?.unitId?.unitNumber || 'Unknown Unit',
    transactionId: record.transactionId,
    landlord: 'Aimtech Tenanto',
    generatedAt: new Date().toISOString(),
  };

  // Create a document record with receipt data
  const document = await DocumentModel.create({
    name: `Rent Receipt ${new Date(record.dueDate).toISOString().split('T')[0]}`,
    category: 'receipt',
    propertyId: record.propertyId,
    unitId: record.unitId,
    tenancyId: record.tenancyId,
    uploadedBy: req.userId,
    visibleTo: ['landlord', 'tenant'],
    description: `Receipt for rent payment of $${record.paidAmount}`,
    fileUrl: `data:application/json;base64,${Buffer.from(JSON.stringify(receiptData)).toString('base64')}`,
    fileSize: Buffer.from(JSON.stringify(receiptData)).length,
    mimeType: 'application/json',
    tags: ['rent', 'receipt', 'generated'],
  });

  res.status(201).json({
    success: true,
    message: 'Receipt generated successfully',
    data: document,
  });
};