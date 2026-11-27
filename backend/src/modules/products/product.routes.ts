import { Router } from 'express';
import { Role } from '../../generated/prisma/client';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { productController } from './product.controller';
import { createProductSchema, listProductsQuerySchema } from './product.validation';
import { slugParamSchema } from '../../validators/common.validation';

const router = Router();

router.get('/', validate({ query: listProductsQuerySchema }), productController.list);
router.get('/:slug', validate({ params: slugParamSchema }), productController.getBySlug);

router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: createProductSchema }),
  productController.create,
);

export default router;
