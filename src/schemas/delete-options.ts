/**
 * Delete options schema for input validation.
 */
import { z } from 'zod';

/**
 * Zod schema for delete options.
 */
export const DeleteOptionsSchema = z.object({
  objectId: z.string().min(1, 'Object ID is required'),
  tenantId: z.string().min(1, 'Tenant ID is required'),
  signal: z.instanceof(AbortSignal).optional(),
});

/**
 * Inferred TypeScript type from DeleteOptionsSchema.
 */
