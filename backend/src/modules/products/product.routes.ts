import { Router } from 'express';
import { Role } from '../../generated/prisma/client';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { productController } from './product.controller';
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
  productImageParamsSchema,
} from './product.validation';
import { idParamSchema, slugParamSchema } from '../../validators/common.validation';
import { imageUpload, MAX_FILES_PER_REQUEST } from '../../config/upload';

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

router.patch(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParamSchema, body: updateProductSchema }),
  productController.update,
);

router.delete(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParamSchema }),
  productController.remove,
);

router.post(
  '/:id/images',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParamSchema }),
  imageUpload.array('images', MAX_FILES_PER_REQUEST),
  productController.uploadImages,
);

router.patch(
  '/:id/images/:imageId/primary',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: productImageParamsSchema }),
  productController.setPrimaryImage,
);

router.delete(
  '/:id/images/:imageId',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: productImageParamsSchema }),
  productController.removeImage,
);

export default router;
