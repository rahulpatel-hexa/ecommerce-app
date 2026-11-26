import { z } from 'zod';
import { paginationQuerySchema } from '../../validators/common.validation';

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  description: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().url('Invalid image URL').optional(),
  parentId: z.number().int().positive().optional(),
});

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(500).nullable(),
    imageUrl: z.string().trim().url('Invalid image URL').nullable(),
    parentId: z.number().int().positive().nullable(),
    isActive: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

export const listCategoriesQuerySchema = paginationQuerySchema.extend({
  search: z
    .string()
    .trim()
    .max(50, 'Search term is too long')
    .optional()
    .transform((value) => value || undefined),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;
