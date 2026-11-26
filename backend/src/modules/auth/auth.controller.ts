import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { authService } from './auth.service';
import { LoginInput, RegisterInput } from './auth.validation';
import { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions } from '../../constants/cookie';
import { ApiError } from '../../utils/ApiError';

export const authController = {
  register: asyncHandler(async (req, res) => {
    const input: RegisterInput = req.body;
    const user = await authService.register(input);
    ApiResponse.created(res, user, 'Registered successfully');
  }),

  login: asyncHandler(async (req, res) => {
    const input: LoginInput = req.body;
    const { user, accessToken } = await authService.login(input);

    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, accessTokenCookieOptions);
    ApiResponse.success(res, user, 'Login successful');
  }),

  getCurrentUser: asyncHandler(async (req, res) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    ApiResponse.success(res, req.user, 'Current user fetched successfully');
  }),

  logout: asyncHandler(async (_req, res) => {
    const { maxAge, ...clearOptions } = accessTokenCookieOptions;
    res.clearCookie(ACCESS_TOKEN_COOKIE, clearOptions);

    ApiResponse.success(res, null, 'Logout successful');
  }),
};
