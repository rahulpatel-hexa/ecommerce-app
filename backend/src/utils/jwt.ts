import jwt, { SignOptions, TokenExpiredError } from 'jsonwebtoken';
import { env } from '../config/env';
import { ApiError } from './ApiError';

export const signAccessToken = (userId: number): string => {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
};

export const verifyAccessToken = (token: string): { userId: number } => {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });

    if (typeof payload === 'string' || !payload.sub) {
      throw ApiError.unauthorized('Invalid token');
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId)) {
      throw ApiError.unauthorized('Invalid token');
    }

    return { userId };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof TokenExpiredError) throw ApiError.unauthorized('Token expired');
    throw ApiError.unauthorized('Invalid token');
  }
};
