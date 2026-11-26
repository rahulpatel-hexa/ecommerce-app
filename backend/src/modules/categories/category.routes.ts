import { Router } from 'express';
import { Role } from '../../generated/prisma/client';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { idParamSchema } from '../../validators/common.validation';
import { categoryController } from './category.controller';
import {
  createCategorySchema,
  listCategoriesQuerySchema,
  updateCategorySchema,
} from './category.validation';

const router = Router();

router.get('/', validate({ query: listCategoriesQuerySchema }), categoryController.list);
router.get('/:slug', categoryController.getBySlug);

router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: createCategorySchema }),
  categoryController.create,
);

router.patch(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParamSchema, body: updateCategorySchema }),
  categoryController.update,
);

router.delete(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParamSchema }),
  categoryController.remove,
);

export default router;
