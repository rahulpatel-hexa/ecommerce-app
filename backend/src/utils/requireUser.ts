import { Request } from 'express';
import { ApiError } from './ApiError';

export const requireUser = (req: Request) => {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user;
};
