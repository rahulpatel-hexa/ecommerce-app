import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client';
import { env } from '../config/env';
import { HTTP_STATUS } from '../constants/httpStatus';
import { ApiError } from '../utils/ApiError';
import multer from 'multer';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let message = 'Internal server error';
  let errors: unknown;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      statusCode = HTTP_STATUS.PAYLOAD_TOO_LARGE;
      message = 'Image is too large. Maximum size is 5 MB';
    } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      statusCode = HTTP_STATUS.BAD_REQUEST;
      message = 'Upload up to 5 images using the "images" field';
    } else {
      statusCode = HTTP_STATUS.BAD_REQUEST;
      message = err.message;
    }
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = HTTP_STATUS.CONFLICT;
      message = 'A record with this value already exists';
    } else if (err.code === 'P2025') {
      statusCode = HTTP_STATUS.NOT_FOUND;
      message = 'Record not found';
    } else if (err.code === 'P2003') {
      statusCode = HTTP_STATUS.BAD_REQUEST;
      message = 'Related record does not exist';
    }
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'Invalid JSON in request body';
  }

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(env.NODE_ENV === 'development' ? { stack: err?.stack } : {}),
  });
};
