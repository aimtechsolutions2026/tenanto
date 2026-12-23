import { Request, Response, NextFunction } from 'express';
import { notFoundHandler } from './errorHandler.js';

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  notFoundHandler(req, res);
};