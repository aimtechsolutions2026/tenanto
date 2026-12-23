import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError.js';

interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

// Multer instance (will be properly set up when multer is installed)
// For now, we use a simple implementation that stores files in memory
let uploadInstance: any = null;

const createMulterUpload = () => {
  if (uploadInstance) return uploadInstance;

  // Simple mock multer that works without the actual package
  uploadInstance = {
    single: (fieldName: string) => (req: Request, res: Response, next: NextFunction) => {
      next();
    },
    array: (fieldName: string, maxCount?: number) => (req: Request, res: Response, next: NextFunction) => {
      next();
    },
    fields: (fields: any) => (req: Request, res: Response, next: NextFunction) => {
      next();
    },
  };

  return uploadInstance;
};

// Simple file filter type
type FileFilterCallback = (error: Error | null, accept: boolean) => void;

const fileFilter = (req: Request, file: MulterFile, cb: FileFilterCallback) => {
  // Allow common file types
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Invalid file type. Only images, PDF, and Office documents are allowed.', 400), false);
  }
};

const upload = createMulterUpload();

// Middleware for single file upload
export const uploadSingle = ( fieldName: string = 'file' ) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const handler = upload.single(fieldName);

    handler(req, res, (err: any) => {
      if (err instanceof AppError) {
        return next(err);
      }
      if (err) {
        return next(new AppError(err.message || 'File upload error', 500));
      }
      next();
    });
  };
};

// Middleware for multiple file upload
export const uploadMultiple = (fieldName: string = 'files', maxCount: number = 5) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const handler = upload.array(fieldName, maxCount);

    handler(req, res, (err: any) => {
      if (err instanceof AppError) {
        return next(err);
      }
      if (err) {
        return next(new AppError(err.message || 'File upload error', 500));
      }
      next();
    });
  };
};