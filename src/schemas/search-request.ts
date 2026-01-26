import { z } from 'zod';
import { StorageClassSchema } from './storage-class.js';

export const SizeRangeSchema = z.object({
  min: z.coerce.number().int().nonnegative().optional(),
  max: z.coerce.number().int().nonnegative().optional(),
});

export const SearchRequestSchema = z
  .object({
    namespace: z.string().min(1, 'Namespace is required').max(255),
    tenantId: z.string().min(1, 'Tenant ID is required'),
    query: z.string().optional(),
    keyContains: z.string().optional(),
    contentType: z.string().optional(),
    storageClass: StorageClassSchema.optional(),
    sizeRange: SizeRangeSchema.optional(),
    limit: z.coerce.number().int().positive().max(1000).default(100).optional(),
    offset: z.coerce.number().int().nonnegative().default(0).optional(),
    signal: z.instanceof(AbortSignal).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.sizeRange && data.sizeRange.min !== undefined && data.sizeRange.max !== undefined) {
      if (data.sizeRange.min > data.sizeRange.max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'sizeRange.min cannot be greater than sizeRange.max',
          path: ['sizeRange'],
        });
      }
    }
  });
