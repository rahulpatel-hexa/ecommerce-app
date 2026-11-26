import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(64),
  // .regex(/[a-z]/, 'Password must contain a lowercase letter')
  // .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  // .regex(/[0-9]/, 'Password must contain a number'),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Invalid 10-digit mobile number')
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(1, 'Password is required').max(64),
});

export type LoginInput = z.infer<typeof loginSchema>;
