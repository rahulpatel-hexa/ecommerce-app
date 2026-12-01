import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { orderController } from './order.controller';
import { createOrderSchema, listOrdersQuerySchema } from './order.validation';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createOrderSchema }), orderController.create);
router.get('/', validate({ query: listOrdersQuerySchema }), orderController.list);

export default router;
