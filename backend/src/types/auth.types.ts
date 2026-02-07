import { z } from 'zod';

export const UserRole = z.enum(['SUPER_ADMIN', 'ADMIN', 'SUBSCRIBED_USER', 'AGENCY_USER', 'PRO_PLUS_USER', 'FREE_USER']);
export type UserRole = z.infer<typeof UserRole>;

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  isVerified: z.boolean().refine(v => v === true, {
    message: "You must be 18+ to register"
  }),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const verifyEmailSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
});

export const resendCodeSchema = z.object({
  email: z.string().email(),
});

export const updateRoleSchema = z.object({
  role: UserRole,
});

export type RegisterData = z.infer<typeof registerSchema>;
export type LoginData = z.infer<typeof loginSchema>;
export type VerifyEmailData = z.infer<typeof verifyEmailSchema>;
export type ResendCodeData = z.infer<typeof resendCodeSchema>;
