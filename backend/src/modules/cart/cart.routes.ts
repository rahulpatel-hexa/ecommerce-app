import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { cartController } from './cart.controller';
import { addCartItemSchema, cartItemParamsSchema, updateCartItemSchema } from './cart.validation';

const router = Router();

router.use(authenticate);

router.post('/items', validate({ body: addCartItemSchema }), cartController.addItem);
router.get('/', cartController.getCart);
router.patch(
  '/items/:itemId',
  validate({ params: cartItemParamsSchema, body: updateCartItemSchema }),
  cartController.updateItem,
);
router.delete(
  '/items/:itemId',
  validate({ params: cartItemParamsSchema }),
  cartController.removeItem,
);

router.delete(
  '/items/:itemId',
  validate({ params: cartItemParamsSchema }),
  cartController.removeItem,
);

router.delete('/', cartController.clearCart);
export default router;
