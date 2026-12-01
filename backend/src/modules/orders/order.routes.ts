import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { orderController } from './order.controller';
import { createOrderSchema } from './order.validation';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createOrderSchema }), orderController.create);

export default router;
