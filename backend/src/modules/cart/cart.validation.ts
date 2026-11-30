import { z } from 'zod';
import { MAX_QUANTITY_PER_ITEM } from '../../constants/cart';

export const addCartItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM).default(1),
});

export const cartItemParamsSchema = z.object({
  itemId: z.string().regex(/^\d{1,9}$/, 'Must be a positive number'),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM),
});

export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
