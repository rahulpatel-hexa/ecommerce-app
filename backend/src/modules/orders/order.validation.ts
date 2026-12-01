import { z } from 'zod';
import { paginationQuerySchema } from '../../validators/common.validation';

export const createOrderSchema = z.object({
  addressId: z.number().int().positive(),
  paymentMethod: z.enum(['COD', 'ONLINE']),
  notes: z
    .string()
    .trim()
    .max(300, 'Notes can be at most 300 characters')
    .optional()
    .transform((value) => value || undefined),
});

export const listOrdersQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
    .optional(),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
