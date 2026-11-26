import { ZodType } from 'zod';
import { asyncHandler } from '../utils/asyncHandler';

interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export const validate = (schemas: ValidationSchemas) =>
  asyncHandler(async (req, res, next) => {
    if (schemas.params) {
      await schemas.params.parseAsync(req.params);
    }

    if (schemas.query) {
      res.locals.query = await schemas.query.parseAsync(req.query);
    }

    if (schemas.body) {
      req.body = await schemas.body.parseAsync(req.body);
    }
    next();
  });
