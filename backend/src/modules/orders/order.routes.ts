import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { orderController } from './order.controller';
import { cancelOrderSchema, createOrderSchema, listOrdersQuerySchema } from './order.validation';
import { idParamSchema } from '../../validators/common.validation';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createOrderSchema }), orderController.create);
router.get('/', validate({ query: listOrdersQuerySchema }), orderController.list);
router.get('/:id', validate({ params: idParamSchema }), orderController.getById);
router.patch(
  '/:id/cancel',
  validate({ params: idParamSchema, body: cancelOrderSchema }),
  orderController.cancel,
);

export default router;
