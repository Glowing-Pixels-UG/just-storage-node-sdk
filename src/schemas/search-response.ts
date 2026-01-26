import { z } from 'zod';
import { StoredObjectSchema } from './stored-object.js';

export const SearchResponseSchema = z.object({
  objects: z.array(StoredObjectSchema),
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
});

export const SearchResponseValidatedSchema = SearchResponseSchema.superRefine((data, ctx) => {
  if (data.objects.length > data.limit) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Objects array length (${data.objects.length}) exceeds limit (${data.limit})`,
      path: ['objects'],
    });
  }
  if (data.offset > data.total) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Offset (${data.offset}) exceeds total (${data.total})`,
      path: ['offset'],
    });
  }
});
