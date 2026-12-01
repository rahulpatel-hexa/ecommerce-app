import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { addressController } from './address.controller';
import { createAddressSchema, idParamSchema, updateAddressSchema } from './address.validation';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createAddressSchema }), addressController.create);
router.get('/', addressController.list);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateAddressSchema }),
  addressController.update,
);
router.patch('/:id/default', validate({ params: idParamSchema }), addressController.setDefault);
router.delete('/:id', validate({ params: idParamSchema }), addressController.remove);

export default router;
