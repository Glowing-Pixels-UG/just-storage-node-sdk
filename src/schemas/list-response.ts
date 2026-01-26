/**
 * List response schema for paginated object listings.
 */
import { z } from 'zod';
import type { ListResponse } from '../types.js';
import { StoredObjectSchema } from './stored-object.js';

/**
 * Schema for paginated list response.
 * Bound to core ListResponse type for stability.
 */
export const ListResponseSchema = z.object({
  objects: z.array(StoredObjectSchema),
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
}) as unknown as z.ZodType<ListResponse>;

/**
 * Validate and ensure pagination invariants.
 */
export const ListResponseValidatedSchema = ListResponseSchema.superRefine((data, ctx) => {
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

/**
 * Inferred TypeScript type from ListResponseValidatedSchema.
 */
