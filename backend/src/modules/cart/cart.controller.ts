import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireUser } from '../../utils/requireUser';
import { cartService } from './cart.service';
import { AddCartItemInput, UpdateCartItemInput } from './cart.validation';

export const cartController = {
  addItem: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: AddCartItemInput = req.body;
    const item = await cartService.addItem(user.id, input);
    ApiResponse.created(res, item, 'Item added to cart');
  }),

  getCart: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const cart = await cartService.getCart(user.id);

    res.set('Cache-Control', 'no-store');
    ApiResponse.success(res, cart, 'Cart fetched successfully');
  }),

  updateItem: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const input: UpdateCartItemInput = req.body;
    const cart = await cartService.updateItemQuantity(user.id, Number(req.params.itemId), input);
    ApiResponse.success(res, cart, 'Cart item updated successfully');
  }),

  removeItem: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const cart = await cartService.removeItem(user.id, Number(req.params.itemId));
    ApiResponse.success(res, cart, 'Item removed from cart');
  }),

  clearCart: asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const cart = await cartService.clearCart(user.id);
    ApiResponse.success(res, cart, 'Cart cleared successfully');
  }),
};
