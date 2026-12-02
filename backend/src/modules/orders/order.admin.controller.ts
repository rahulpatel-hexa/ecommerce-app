import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireUser } from '../../utils/requireUser';
import { adminOrderService } from './order.admin.service';
import { ListAdminOrdersQuery, UpdateOrderStatusInput } from './order.admin.validation';

export const adminOrderController = {
  list: asyncHandler(async (_req, res) => {
    const query: ListAdminOrdersQuery = res.locals.query;
    const { orders, meta } = await adminOrderService.list(query);

    res.set('Cache-Control', 'no-store');
    ApiResponse.paginated(res, orders, meta, 'Orders fetched successfully');
  }),

  getById: asyncHandler(async (req, res) => {
    const order = await adminOrderService.getById(Number(req.params.id));

    res.set('Cache-Control', 'no-store');
    ApiResponse.success(res, order, 'order fetched successfully');
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const admin = requireUser(req);
    const input: UpdateOrderStatusInput = req.body;
    const order = await adminOrderService.updateStatus(admin.id, Number(req.params.id), input);
    ApiResponse.success(res, order, 'Order status updated successfully');
  }),
};
