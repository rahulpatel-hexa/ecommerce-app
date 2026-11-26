import { Response } from 'express';
import { HTTP_STATUS } from '../constants/httpStatus';
import { PaginationMeta } from './pagination';

interface SuccessBody<T> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    message = 'Success',
    statusCode: number = HTTP_STATUS.OK,
    meta?: Record<string, unknown>,
  ) {
    const body: SuccessBody<T> = { success: true, message, data };
    if (meta) body.meta = meta;
    return res.status(statusCode).json(body);
  }

  static created<T>(res: Response, data: T, message = 'Created successfully') {
    return ApiResponse.success(res, data, message, HTTP_STATUS.CREATED);
  }

  static paginated<T>(res: Response, data: T[], meta: PaginationMeta, message = 'Suceess') {
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message,
      data,
      meta,
    });
  }
}
