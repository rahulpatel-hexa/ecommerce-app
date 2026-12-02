import { z } from 'zod';
import { isValidDateString } from '../../utils/date';
import { paginationQuerySchema } from '../../validators/common.validation';

const dateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine(isValidDateString, 'Invalid date');

export const listAdminOrdersQuerySchema = paginationQuerySchema
  .extend({
    status: z
      .enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
      .optional(),
    paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
    paymentMethod: z.enum(['COD', 'ONLINE']).optional(),
    from: dateString.optional(),
    to: dateString.optional(),
    search: z
      .string()
      .trim()
      .max(50, 'Search term is too long')
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((data) => !data.from || !data.to || data.from <= data.to, {
    message: 'from cannot be after to',
    path: ['from'],
  });

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
    note: z
      .string()
      .trim()
      .max(200, 'Note can be at most 200 characters')
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((data) => data.status !== 'CANCELLED' || (data.note && data.note.length >= 3), {
    message: 'A reason (note) is required when cancelling an order',
    path: ['note'],
  });

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export type ListAdminOrdersQuery = z.infer<typeof listAdminOrdersQuerySchema>;
