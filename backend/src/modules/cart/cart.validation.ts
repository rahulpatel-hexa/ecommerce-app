import { z } from 'zod';
import { MAX_QUANTITY_PER_ITEM } from '../../constants/cart';

export const addCartItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM).default(1),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
