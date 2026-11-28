import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireUser } from '../../utils/requireUser';
import { cartService } from './cart.service';
import { AddCartItemInput } from './cart.validation';

export const cartController = {
  addItem: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: AddCartItemInput = req.body;
    const item = await cartService.addItem(user.id, input);
    ApiResponse.created(res, item, 'Item added to cart');
  }),
};
