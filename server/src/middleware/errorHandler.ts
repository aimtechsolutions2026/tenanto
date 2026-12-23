import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/index.js';

interface MongooseValidationError extends Error {
  errors: Record<string, { message: string }>;
  name: 'ValidationError';
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error:', err);

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details && { details: err.details }),
    });
    return;
  }

  // Zod validation error
  if (err instanceof ZodError || err.name === 'ZodError') {
    const zodErr = err as ZodError;
    const messages = zodErr.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; ');
    res.status(400).json({
      success: false,
      message: messages || 'Validation failed',
    });
    return;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const mongooseErr = err as MongooseValidationError;
    const messages = Object.values(mongooseErr.errors).map(e => e.message).join('; ');
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      details: messages,
    });
    return;
  }

  // Mongoose duplicate key error
  if (err.name === 'MongoServerError' && (err as any).code === 11000) {
    const field = Object.keys((err as any).keyValue || {})[0];
    res.status(409).json({
      success: false,
      message: `${field} already exists`,
    });
    return;
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    res.status(400).json({
      success: false,
      message: 'Invalid ID format',
    });
    return;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({
      success: false,
      message: 'Invalid token',
    });
    return;
  }

  if (err.name === 'TokenExpiredError') {
    res.status(401).json({
      success: false,
      message: 'Token expired',
    });
    return;
  }

  // Default error
  res.status(500).json({
    success: false,
    message: config.nodeEnv === 'production' ? 'Internal server error' : err.message,
    ...(config.nodeEnv !== 'production' && { stack: err.stack }),
  });
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
};