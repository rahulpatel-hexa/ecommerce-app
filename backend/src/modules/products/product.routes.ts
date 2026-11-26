import { Router } from 'express';
import { Role } from '../../generated/prisma/client';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { productController } from './product.controller';
import { createProductSchema } from './product.validation';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: createProductSchema }),
  productController.create,
);

export default router;
