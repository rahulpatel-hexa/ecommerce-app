import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { cartController } from './cart.controller';
import { addCartItemSchema } from './cart.validation';

const router = Router();

router.use(authenticate);

router.post('/items', validate({ body: addCartItemSchema }), cartController.addItem);
router.get('/', cartController.getCart);

export default router;
