import { z } from 'zod';

export const weddingSubmissionSchema = z
  .object({
    name: z.string().normalize().trim().min(1).max(80),
    jiangxiGuests: z.number().int().positive().max(2147483647).nullable(),
    hubeiGuests: z.number().int().positive().max(2147483647).nullable(),
    notes: z.string().trim().max(2000),
    editCode: z
      .string()
      .transform((value) => value.replace(/[\s-]/g, '').toLowerCase())
      .pipe(z.string().regex(/^[a-f0-9]{32}$/)),
    confirmUpdate: z.boolean().default(false),
    expectedVersion: z.number().int().positive().optional(),
  })
  .refine((value) => value.jiangxiGuests !== null || value.hubeiGuests !== null, {
    message: '请至少选择一场婚宴',
    path: ['jiangxiGuests'],
  })
  .refine((value) => !value.confirmUpdate || value.expectedVersion !== undefined, {
    message: '请先确认已有回执',
    path: ['expectedVersion'],
  });
