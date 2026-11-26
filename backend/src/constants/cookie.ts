import { CookieOptions } from 'express';
import { env } from '../config/env';

export const ACCESS_TOKEN_COOKIE = 'accessToken';

export const accessTokenCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 24 * 60 * 60 * 1000, // 1 day
};
