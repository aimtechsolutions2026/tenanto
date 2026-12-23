import { Request, Response, NextFunction } from 'express';
import { notFoundHandler } from './errorHandler';

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  notFoundHandler(req, res);
};