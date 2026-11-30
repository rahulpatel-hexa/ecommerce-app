import { z } from 'zod';

const addressFieldsSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Invalid 10-digit mobile number'),
  line1: z.string().trim().min(3, 'Address line 1 is too short').max(150),
  line2: z
    .string()
    .trim()
    .max(150)
    .optional()
    .transform((value) => value || undefined),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Invalid 6-digit pincode'),
});

export const createAddressSchema = addressFieldsSchema.extend({
  isDefault: z.boolean().default(false),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^\d{1,9}$/, 'Id must be a positive number'),
});

export const updateAddressSchema = addressFieldsSchema;

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
