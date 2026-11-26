import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../utils/jwt';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { ACCESS_TOKEN_COOKIE } from '../constants/cookie';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const accessToken = req.cookies?.[ACCESS_TOKEN_COOKIE];

  if (!accessToken) {
    throw ApiError.unauthorized('Authentication required');
  }

  const { userId } = verifyAccessToken(accessToken);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      deletedAt: true,
    },
  });

  if (!user || !user.isActive || user.deletedAt !== null) {
    throw ApiError.unauthorized('Account not found or disabled');
  }

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  next();
});
