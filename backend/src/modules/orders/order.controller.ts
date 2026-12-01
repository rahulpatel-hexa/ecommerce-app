import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireUser } from '../../utils/requireUser';
import { orderService } from './order.service';
import { CreateOrderInput } from './order.validation';

export const orderController = {
  create: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: CreateOrderInput = req.body;
    const order = await orderService.create(user.id, input);
    ApiResponse.created(res, order, 'Order placed successfully');
  }),
};
