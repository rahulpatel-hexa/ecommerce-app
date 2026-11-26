import { z } from 'zod';

const moneySchema = z
  .union([z.string(), z.number()])
  .transform((value) => String(value).trim())
  .pipe(
    z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, 'Must be a valid amount with up to 2 decimal places'),
  )
  .refine((value) => Number(value) > 0, 'Must be greater than 0');

export const createProductSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    description: z
      .string()
      .trim()
      .max(5000, 'Description is too long')
      .optional()
      .transform((value) => value || undefined),
    price: moneySchema,
    compareAtPrice: moneySchema.optional(),
    stock: z.number().int().min(0).max(1_000_000).default(0),
    sku: z.string().trim().min(2).max(40).toUpperCase().optional(),
    categoryId: z.number().int().positive(),
  })
  .refine(
    (data) => data.compareAtPrice === undefined || Number(data.compareAtPrice) > Number(data.price),
    {
      message: 'Compare-at price must be greater than price',
      path: ['compareAtPrice'],
    },
  );

export type CreateProductInput = z.infer<typeof createProductSchema>;
