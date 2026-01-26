/**
 * List options schema for input validation.
 */
import { z } from 'zod';

/**
 * Zod schema for list options with pagination validation.
 */
export const ListOptionsSchema = z
  .object({
    namespace: z.string().min(1, 'Namespace is required').max(255),
    tenantId: z.string().min(1, 'Tenant ID is required'),
    limit: z.coerce
      .number()
      .int()
      .positive()
      .max(1000, 'Limit cannot exceed 1000')
      .default(50)
      .optional(),
    offset: z.coerce.number().int().nonnegative().default(0).optional(),
    signal: z.instanceof(AbortSignal).optional(),
  })
  .superRefine((data, ctx) => {
    // Warn if offset is very large (potential performance issue)
    if (data.offset && data.offset > 10000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Large offset (${data.offset}) may cause performance issues. Consider using cursor-based pagination.`,
        path: ['offset'],
      });
    }
  });

/**
 * Inferred TypeScript type from ListOptionsSchema.
 */

/**
 * Normalized list options with sensible defaults.
 * Uses z.preprocess to normalize input before validation (Zod v4 pattern).
 */
export const ListOptionsNormalizedSchema = z.preprocess((data: unknown) => {
  if (typeof data === 'object' && data !== null) {
    const obj = data as Record<string, unknown>;
    return {
      ...obj,
      namespace:
        typeof obj['namespace'] === 'string'
          ? (obj['namespace'] as string).toLowerCase()
          : obj['namespace'],
      limit: obj['limit'] ?? 50,
      offset: obj['offset'] ?? 0,
    };
  }
  return data;
}, ListOptionsSchema);

/**
 * Inferred TypeScript type from ListOptionsNormalizedSchema.
 */
