import { z } from 'zod';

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

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
