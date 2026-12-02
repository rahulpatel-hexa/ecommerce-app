import { Router } from 'express';
import { adminOrderController } from './order.admin.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { listAdminOrdersQuerySchema, updateOrderStatusSchema } from './order.admin.validation';
import { Role } from '../../generated/prisma/client';
import { idParamSchema } from '../../validators/common.validation';

const router = Router();

router.use(authenticate, authorize(Role.ADMIN));

router.get('/', validate({ query: listAdminOrdersQuerySchema }), adminOrderController.list);
router.get('/:id', validate({ params: idParamSchema }), adminOrderController.getById);
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateOrderStatusSchema }),
  adminOrderController.updateStatus,
);

export default router;
