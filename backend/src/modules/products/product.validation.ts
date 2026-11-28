import { z } from 'zod';
import { paginationQuerySchema } from '../../validators/common.validation';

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

const priceFilter = z
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, 'Must be a valid amount');

export const listProductsQuerySchema = paginationQuerySchema
  .extend({
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).default('newest'),
    categorySlug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid category slug')
      .optional(),
    minPrice: priceFilter.optional(),
    maxPrice: priceFilter.optional(),
    inStock: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    search: z
      .string()
      .trim()
      .max(50, 'Search term is too long')
      .optional()
      .transform((value) => value || undefined),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      Number(data.minPrice) <= Number(data.maxPrice),
    { message: 'minPrice cannot be greater than maxPrice', path: ['minPrice'] },
  );

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z
      .string()
      .trim()
      .max(5000, 'Description is too long')
      .nullable()
      .transform((value) => value || null),
    price: moneySchema,
    compareAtPrice: moneySchema.nullable(),
    stock: z.number().int().min(0).max(1_000_000),
    sku: z.string().trim().min(2).max(40).toUpperCase().nullable(),
    categoryId: z.number().int().positive(),
    isActive: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  })
  .refine(
    (data) =>
      data.price === undefined ||
      data.compareAtPrice === undefined ||
      data.compareAtPrice === null ||
      Number(data.compareAtPrice) > Number(data.price),
    {
      message: 'Compare-at price must be greater than price',
      path: ['compareAtPrice'],
    },
  );

const idString = z.string().regex(/^\d{1,9}$/, 'Must be a positive number');

export const productImageParamsSchema = z.object({
  id: idString,
  imageId: idString,
});

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
