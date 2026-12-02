import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireUser } from '../../utils/requireUser';
import { orderService } from './order.service';
import { CancelOrderInput, CreateOrderInput, ListOrdersQuery } from './order.validation';

export const orderController = {
  create: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: CreateOrderInput = req.body;
    const order = await orderService.create(user.id, input);
    ApiResponse.created(res, order, 'Order placed successfully');
  }),

  list: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const query: ListOrdersQuery = res.locals.query;
    const { orders, meta } = await orderService.list(user.id, query);

    res.set('Cache-Control', 'no-store');
    ApiResponse.paginated(res, orders, meta, 'Orders fetched successfully');
  }),

  getById: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const order = await orderService.getById(user.id, Number(req.params.id));
    res.set('Cache-Control', 'no-store');
    ApiResponse.success(res, order, 'Order fetched successfully');
  }),

  cancel: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: CancelOrderInput = req.body;
    const order = await orderService.cancel(user.id, Number(req.params.id), input);
    ApiResponse.success(res, order, 'Order cancelled successfully');
  }),
};
