import { z } from 'zod';

export const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, 'Photo URL is required.')
  .max(500)
  .refine(
    (val) =>
      /^https?:\/\//i.test(val) ||
      /^\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/i.test(val) ||
      val === '/avatar-placeholder.svg',
    'Photo URL must use http(s):// or a verified /uploads/ image path.'
  );

const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const companionInputSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  age: z.number().int().min(18, 'Companion must be at least 18 years old.').max(99),
  city: z.string().trim().min(2, 'City is required.').max(80),
  bio: z.string().trim().min(10, 'Bio must be at least 10 characters.').max(600),
  photo_url: safeImageUrlSchema,
  interests: z.array(z.string().trim().min(1).max(40)).max(12),
  hourly_rate: z.number().int().min(200, 'Hourly rate must be at least ₹200.').max(10000),
  languages: z.array(z.string().trim().min(1).max(40)).min(1, 'At least one language is required.').max(8),
  available_days: z.array(z.enum(VALID_DAYS)).min(1).max(7).optional(),
  available_hours: z.string().trim().min(5).max(40).optional(),
  is_available: z.boolean().optional(),
});

export const companionPatchSchema = companionInputSchema.partial();

export const bookingStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
});

export const verificationSubmitSchema = z.object({
  idDocType: z.enum(['Aadhaar', 'PAN', 'Driving License', 'Passport']),
  idDocLast4: z.string().trim().regex(/^\d{4}$/, 'Enter the last 4 digits of your government ID.'),
});

export const adminVerificationSchema = z.object({
  verificationStatus: z.enum(['unverified', 'pending', 'verified', 'rejected']),
});

export const adminModerationSchema = z.object({
  isSuspended: z.boolean(),
});
